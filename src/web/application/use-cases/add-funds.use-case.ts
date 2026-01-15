
import { IPaymentRepository } from "../../domain/repositories/payment.repository.interface";
import { IPaymentAdapter } from "../../domain/interfaces/payment-adapter.interface";
import { ICoreClient } from "../../domain/interfaces/core-client.interface";
import { CreditCardInfo, Payment } from "../../domain/entities/payment.entity";

export interface AddFundsDTO {
  userId: number; 
  amount: number;
  cardInfo: CreditCardInfo;
}

export interface AddFundsResponse {
  success: boolean;
  payment: Payment;
  newBalance?: number;
  errorMessage?: string;
}

export class AddFundsUseCase {
  constructor(
    private paymentRepository: IPaymentRepository,
    private paymentAdapter: IPaymentAdapter,
    private coreClient: ICoreClient
  ) {}

  async execute(dto: AddFundsDTO): Promise<AddFundsResponse> {
    try {
      if (!Number.isInteger(dto.amount) || dto.amount <= 0) {
        throw new Error("Amount must be a positive integer");
      }

      const payment = await this.paymentRepository.create({
        userId: dto.userId.toString(),
        amount: dto.amount,
        currency: "USD",
        method: "credit_card",
        status: "pending",
        cardLast4: dto.cardInfo.cardNumber.slice(-4),
      });

      const paymentResult = await this.paymentAdapter.processPayment({
        amount: dto.amount,
        currency: "USD",
        cardInfo: dto.cardInfo,
        userId: dto.userId.toString(),
      });

      if (!paymentResult.success) {
        await this.paymentRepository.updateStatus(
          payment.id,
          "failed",
          undefined,
          paymentResult.errorMessage
        );

        const failedPayment: Payment = {
          ...payment,
          status: "failed" as const,
          ...(paymentResult.errorMessage && {
            failureReason: paymentResult.errorMessage,
          }),
        };

        const response: AddFundsResponse = {
          success: false,
          payment: failedPayment,
          newBalance: 0, 
          ...(paymentResult.errorMessage && {
            errorMessage: paymentResult.errorMessage,
          }),
        };

        return response;
      }

      const completedAt = new Date();
      await this.paymentRepository.updateStatus(
        payment.id,
        "completed",
        completedAt,
        undefined
      );

      let newBalance: number | undefined;
      try {
        newBalance = await this.coreClient.updateBalance(
          dto.userId.toString(),
          dto.amount
        );

        console.log(
          `✅ Funds added: userId=${dto.userId} amount=${dto.amount} newBalance=${newBalance}`
        );
      } catch (updateError) {
        console.error(
          "Payment processed but failed to update balance in Core",
          {
            userId: dto.userId,
            amount: dto.amount,
            paymentId: payment.id,
            externalTransactionId: (paymentResult as { transactionId?: string })
              .transactionId,
            error:
              updateError instanceof Error
                ? updateError.message
                : String(updateError),
          }
        );
      }

      const completedPayment: Payment = {
        ...payment,
        status: "completed" as const,
        completedAt,
        ...(paymentResult.transactionId && {
          externalTransactionId: paymentResult.transactionId,
        }),
      };

      const response: AddFundsResponse = {
        success: true,
        payment: completedPayment,
      };

      if (typeof newBalance === "number") {
        response.newBalance = newBalance;
      } else {
        response.errorMessage =
          "Payment completed, but failed to update balance in Core";
      }

      return response;
    } catch (error) {
      console.error("Add funds error:", error);
      throw new Error(
        error instanceof Error ? error.message : "Failed to add funds"
      );
    }
  }
}
