
import { Request, Response } from "express";
import { AddFundsUseCase } from "../../application/use-cases/add-funds.use-case";
import { CreditCard } from "../../domain/value-objects/credit-card.vo";
import { Money } from "../../domain/value-objects/money.vo";

export class PaymentController {
  constructor(private addFundsUseCase: AddFundsUseCase) {}

  addFunds = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: "Unauthorized",
        });
        return;
      }

      const { amount, cardInfo } = req.body;

      if (!amount || !cardInfo) {
        res.status(400).json({
          success: false,
          error: "Missing required fields: amount and cardInfo",
        });
        return;
      }

      const numericAmount = Number(amount);
      if (!Number.isInteger(numericAmount) || numericAmount <= 0) {
        res.status(400).json({
          success: false,
          error: "Amount must be a positive integer",
        });
        return;
      }

      const money = Money.create(numericAmount);
      const creditCard = CreditCard.create(
        cardInfo.cardNumber,
        cardInfo.cardholderName,
        cardInfo.expirationDate,
        cardInfo.cvv
      );

      const result = await this.addFundsUseCase.execute({
        userId,
        amount: money.amount,
        cardInfo: creditCard.toCardInfo(),
      });

      if (result.success) {
        res.status(200).json({
          success: true,
          data: {
            payment: result.payment,
            newBalance: result.newBalance,
          },
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.errorMessage || "Payment failed",
          data: {
            payment: result.payment,
          },
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      res.status(400).json({ success: false, error: message });
    }
  };
}
