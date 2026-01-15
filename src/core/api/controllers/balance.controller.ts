import { Request, Response } from "express";
import { IBalanceRepository } from "../../domain/repositories/balance.repository.interface";

export class BalanceController {
  constructor(private balanceRepository: IBalanceRepository) {}

  
  getBalance = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = parseInt(req.params.userId || "0");

      if (isNaN(userId)) {
        res.status(400).json({
          success: false,
          error: "Invalid user ID",
        });
        return;
      }

      const balance = await this.balanceRepository.getBalance(userId);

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

  
  addBalance = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = parseInt(req.params.userId || "0");
      const { amount } = req.body;

      if (isNaN(userId)) {
        res.status(400).json({
          success: false,
          error: "Invalid user ID",
        });
        return;
      }

      if (!amount || amount <= 0) {
        res.status(400).json({
          success: false,
          error: "Amount must be positive",
        });
        return;
      }

      const newBalance = await this.balanceRepository.addToBalance(
        userId,
        amount
      );

      res.status(200).json({
        success: true,
        data: {
          userId,
          balance: newBalance,
          added: amount,
        },
        message: "Balance updated successfully",
      });
    } catch (error) {
      console.error("Error adding balance:", error);
      res.status(500).json({
        success: false,
        error: "Failed to add balance",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  
  deductBalance = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = parseInt(req.params.userId || "0");
      const { amount } = req.body;

      if (isNaN(userId)) {
        res.status(400).json({
          success: false,
          error: "Invalid user ID",
        });
        return;
      }

      if (!amount || amount <= 0) {
        res.status(400).json({
          success: false,
          error: "Amount must be positive",
        });
        return;
      }

      const newBalance = await this.balanceRepository.deductFromBalance(
        userId,
        amount
      );

      res.status(200).json({
        success: true,
        data: {
          userId,
          balance: newBalance,
          deducted: amount,
        },
        message: "Balance deducted successfully",
      });
    } catch (error) {
      console.error("Error deducting balance:", error);

      if (
        error instanceof Error &&
        error.message.includes("Insufficient balance")
      ) {
        res.status(400).json({
          success: false,
          error: "Insufficient balance",
          message: error.message,
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: "Failed to deduct balance",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };
}
