import {
  IStripeAdapter,
  StripeDepositRequest,
} from "../../domain/interfaces/stripe-adapter.interface";
import { ICoreClient } from "../../domain/interfaces/core-client.interface";

export interface DepositRequest {
  userId: string;
  userEmail: string;
  amountCents: number;
  currency: string;
  stripeToken?: string;
  paymentMethodId?: string;
}

export interface DepositResult {
  success: boolean;
  message: string;
  transactionId?: string;
  newBalance?: number;
  error?: string;
}

export class DepositUseCase {
  constructor(
    private stripeAdapter: IStripeAdapter,
    private coreClient: ICoreClient
  ) {}

  async execute(request: DepositRequest): Promise<DepositResult> {
    if (!request.userEmail || !request.userEmail.includes("@")) {
      return {
        success: false,
        message: "Valid email is required",
        error: "INVALID_EMAIL",
      };
    }

    if (
      !Number.isInteger(request.amountCents) ||
      request.amountCents <= 0
    ) {
      return {
        success: false,
        message: "Amount must be a positive integer",
        error: "INVALID_AMOUNT",
      };
    }

    if (!request.currency || request.currency.length !== 3) {
      return {
        success: false,
        message: "Valid currency code is required (e.g., USD)",
        error: "INVALID_CURRENCY",
      };
    }

    if (!request.stripeToken && !request.paymentMethodId) {
      return {
        success: false,
        message: "Either stripeToken or paymentMethodId is required",
        error: "MISSING_PAYMENT_METHOD",
      };
    }

    const stripeRequest: StripeDepositRequest = {
      userEmail: request.userEmail,
      amount: request.amountCents,
      currency: request.currency,
    };

    if (request.stripeToken) {
      stripeRequest.stripeToken = request.stripeToken;
    }
    if (request.paymentMethodId) {
      stripeRequest.paymentMethodId = request.paymentMethodId;
    }

    const result = await this.stripeAdapter.createDeposit(stripeRequest);

    const depositResult: DepositResult = {
      success: result.success,
      message: result.message,
    };

    if (result.transactionId) {
      depositResult.transactionId = result.transactionId;
    }
    if (result.error) {
      depositResult.error = result.error;
    }

    if (result.success && request.userId) {
      try {
        const amountUnits = request.amountCents / 100;
        const newBalance = await this.coreClient.updateBalance(
          request.userId,
          amountUnits
        );
        depositResult.newBalance = newBalance;
        depositResult.message = `${
          result.message
        }. New balance: $${newBalance.toFixed(2)}`;
      } catch (error: any) {
        console.error("Failed to update balance in Core after deposit", {
          userId: request.userId,
          email: request.userEmail,
          amountCents: request.amountCents,
          transactionId: result.transactionId,
          error: error instanceof Error ? error.message : String(error),
        });
        depositResult.message = `${result.message}. Warning: Balance update failed.`;
      }
    }

    return depositResult;
  }
}
