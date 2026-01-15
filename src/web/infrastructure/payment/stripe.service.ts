import Stripe from "stripe";
import {
  IStripeAdapter,
  StripeDepositRequest,
  StripePaymentResult,
} from "../../domain/interfaces/stripe-adapter.interface";


export class StripeService implements IStripeAdapter {
  private stripe: Stripe;

  constructor(secretKey: string) {
    if (!secretKey || !secretKey.startsWith("sk_")) {
      throw new Error("Invalid Stripe secret key. Must start with sk_");
    }

    this.stripe = new Stripe(secretKey, {
      apiVersion: "2025-02-24.acacia",
    });
  }

  async createDeposit(
    request: StripeDepositRequest
  ): Promise<StripePaymentResult> {
    try {
      if (request.amount <= 0) {
        return {
          success: false,
          message: "Amount must be greater than 0",
          error: "INVALID_AMOUNT",
        };
      }

      if (!request.stripeToken && !request.paymentMethodId) {
        return {
          success: false,
          message: "Either stripeToken or paymentMethodId is required",
          error: "MISSING_PAYMENT_METHOD",
        };
      }

      const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
        amount: request.amount,
        currency: request.currency.toLowerCase(),
        description: `Deposit for ${request.userEmail}`,
        receipt_email: request.userEmail,
        confirm: true,
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: "never",
        },
      };

      if (request.stripeToken) {
        try {
          const charge = await this.stripe.charges.create({
            amount: request.amount,
            currency: request.currency.toLowerCase(),
            source: request.stripeToken,
            description: `Deposit for ${request.userEmail}`,
            receipt_email: request.userEmail,
          });

          if (charge.status === "succeeded") {
            return {
              success: true,
              transactionId: charge.id,
              message: "Payment processed successfully",
            };
          } else {
            return {
              success: false,
              transactionId: charge.id,
              message: `Payment failed with status: ${charge.status}`,
              error: charge.failure_code || charge.status,
            };
          }
        } catch (error) {
          return this.handleStripeError(error);
        }
      }

      if (request.paymentMethodId) {
        paymentIntentParams.payment_method = request.paymentMethodId;
        const paymentIntent = await this.stripe.paymentIntents.create(
          paymentIntentParams
        );

        return this.handlePaymentIntentResult(paymentIntent);
      }

      return {
        success: false,
        message: "No payment method provided",
        error: "MISSING_PAYMENT_METHOD",
      };
    } catch (error) {
      return this.handleStripeError(error);
    }
  }

  private handlePaymentIntentResult(
    paymentIntent: Stripe.PaymentIntent
  ): StripePaymentResult {
    if (paymentIntent.status === "succeeded") {
      return {
        success: true,
        transactionId: paymentIntent.id,
        message: "Payment processed successfully",
      };
    } else if (paymentIntent.status === "processing") {
      return {
        success: true,
        transactionId: paymentIntent.id,
        message: "Payment is being processed",
      };
    } else {
      return {
        success: false,
        transactionId: paymentIntent.id,
        message: `Payment failed with status: ${paymentIntent.status}`,
        error: paymentIntent.status,
      };
    }
  }

  private handleStripeError(error: any): StripePaymentResult {
    console.error("Stripe error:", error.message);

    if (error.type === "StripeCardError") {
      return {
        success: false,
        message: error.message || "Card was declined",
        error: error.code || "CARD_ERROR",
      };
    } else if (error.type === "StripeInvalidRequestError") {
      return {
        success: false,
        message: "Invalid request to payment processor",
        error: "INVALID_REQUEST",
      };
    } else if (error.type === "StripeAPIError") {
      return {
        success: false,
        message: "Payment processor error. Please try again later.",
        error: "API_ERROR",
      };
    } else {
      return {
        success: false,
        message: error.message || "An unexpected error occurred",
        error: "UNKNOWN_ERROR",
      };
    }
  }
}
