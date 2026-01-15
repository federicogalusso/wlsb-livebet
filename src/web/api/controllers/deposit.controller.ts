import { Request, Response } from "express";
import { DepositUseCase } from "../../application/use-cases/deposit-funds.use-case";

export class DepositController {
  constructor(private depositUseCase: DepositUseCase) {}

  async createDeposit(req: Request, res: Response): Promise<void> {
    try {
      const { userEmail, amountCents, currency, stripeToken, paymentMethodId } =
        req.body;

      const userId = (req as any).user?.userId;

      if (
        userEmail == null ||
        amountCents == null ||
        currency == null
      ) {
        res.status(400).json({
          status: "failure",
          message:
            "Missing required fields: userEmail, amountCents, currency",
        });
        return;
      }

      const numericAmountCents = Number(amountCents);
      if (!Number.isInteger(numericAmountCents) || numericAmountCents <= 0) {
        res.status(400).json({
          status: "failure",
          message: "amountCents must be a positive integer",
        });
        return;
      }

      const result = await this.depositUseCase.execute({
        userId: userId?.toString(),
        userEmail,
        amountCents: numericAmountCents,
        currency,
        stripeToken,
        paymentMethodId,
      });

      if (result.success) {
        res.status(200).json({
          status: "success",
          message: result.message,
          transactionId: result.transactionId,
          newBalance: result.newBalance,
        });
      } else {
        res.status(400).json({
          status: "failure",
          message: result.message,
          error: result.error,
        });
      }
    } catch (error: any) {
      console.error("Deposit controller error:", error);
      res.status(500).json({
        status: "failure",
        message: "Internal server error",
        error: error.message,
      });
    }
  }
}
