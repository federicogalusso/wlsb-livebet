import { CreditCardInfo } from "../../domain/entities/payment.entity";
import {
  IPaymentAdapter,
  PaymentRequest,
  PaymentResponse,
} from "../../domain/interfaces/payment-adapter.interface";

export class PaymentGatewayService implements IPaymentAdapter {
  private apiUrl: string;
  private apiKey: string;

  constructor(apiUrl: string, apiKey: string) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      this.validateCardInfo(request.cardInfo);
      const isSuccess = Math.random() > 0.1;

      if (isSuccess) {
        return {
          success: true,
          transactionId: `TXN-${Date.now()}-${Math.floor(
            Math.random() * 10000
          )}`,
          cardLast4: request.cardInfo.cardNumber.slice(-4),
        };
      } else {
        return {
          success: false,
          errorMessage: "Payment declined by issuing bank",
          cardLast4: request.cardInfo.cardNumber.slice(-4),
        };
      }

    } catch (error) {
      console.error("Payment processing error:", error);
      return {
        success: false,
        errorMessage:
          error instanceof Error ? error.message : "Payment processing failed",
      };
    }
  }

  private validateCardInfo(cardInfo: CreditCardInfo): void {
    if (!/^\d{16}$/.test(cardInfo.cardNumber.replace(/\s/g, ""))) {
      throw new Error("Invalid card number. Must be 16 digits.");
    }

    if (
      !cardInfo.cardholderName ||
      cardInfo.cardholderName.trim().length === 0
    ) {
      throw new Error("Cardholder name is required.");
    }

    if (!/^\d{2}\/\d{2}$/.test(cardInfo.expirationDate)) {
      throw new Error("Invalid expiration date format. Use MM/YY.");
    }

    const parts = cardInfo.expirationDate.split("/").map(Number);
    const month = parts[0];
    const year = parts[1];

    if (month === undefined || year === undefined) {
      throw new Error("Invalid expiration date.");
    }

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear() % 100;
    const currentMonth = currentDate.getMonth() + 1;

    if (year < currentYear || (year === currentYear && month < currentMonth)) {
      throw new Error("Card has expired.");
    }

    if (!/^\d{3}$/.test(cardInfo.cvv)) {
      throw new Error("Invalid CVV. Must be 3 digits.");
    }
  }

  async refundPayment(
    transactionId: string,
    amount: number
  ): Promise<PaymentResponse> {
    try {
      return {
        success: true,
        transactionId: `REFUND-${transactionId}`,
      };
    } catch (error) {
      return {
        success: false,
        errorMessage: error instanceof Error ? error.message : "Refund failed",
      };
    }
  }
}
