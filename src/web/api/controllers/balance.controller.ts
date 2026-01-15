import { Request, Response } from "express";
import { GetBalanceUseCase } from "../../application/use-cases/get-balance.use-case";

export class BalanceController {
  constructor(private getBalanceUseCase: GetBalanceUseCase) {}

  getBalance = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: "Unauthorized",
        });
        return;
      }

      const balance = await this.getBalanceUseCase.execute(userId);

      res.status(200).json({
        success: true,
        data: {
          userId,
          balance,
        },
      });
    } catch (error) {
      console.error("Error fetching balance:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch balance",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };
}
