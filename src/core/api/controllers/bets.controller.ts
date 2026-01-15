import { Request, Response } from "express";
import { IBetRepository } from "../../domain/repositories/bet.repository.interface";
import { PlaceBetService } from "../../application/services/place-bet.service";

export class BetsController {
  constructor(
    private betRepository: IBetRepository,
    private placeBetService: PlaceBetService
  ) {}

  placeBet = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, eventId, betType, amount, requestId } = req.body;

      const bet = await this.placeBetService.execute({
        userId,
        eventId,
        betType,
        amount,
        requestId,
      });

      res.status(201).json({
        success: true,
        data: bet,
        message: "Bet placed successfully",
      });
    } catch (error) {
      console.error("Error placing bet", {
        body: req.body,
        error: error instanceof Error ? error.message : String(error),
      });

      const message = error instanceof Error ? error.message : "Unknown error";

      if (message === "Insufficient balance") {
        res.status(400).json({ success: false, error: "Insufficient balance" });
        return;
      }

      if (message === "Event not found") {
        res.status(404).json({ success: false, error: message });
        return;
      }

      if (
        message.startsWith("Missing") ||
        message.startsWith("Invalid") ||
        message.startsWith("Bet amount") ||
        message.startsWith("Cannot bet") ||
        message.startsWith("Odds not available")
      ) {
        res.status(400).json({ success: false, error: message });
        return;
      }

      res.status(500).json({
        success: false,
        error: "Failed to place bet",
        message,
      });
    }
  };

  getUserBets = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.params.userId;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: "User ID is required",
        });
        return;
      }

      const bets = await this.betRepository.findByUserId(userId);

      res.status(200).json({
        success: true,
        data: {
          bets,
          total: bets.length,
        },
      });
    } catch (error) {
      console.error("Error fetching user bets:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch bets",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  getBetById = async (req: Request, res: Response): Promise<void> => {
    try {
      const betId = req.params.id;

      if (!betId) {
        res.status(400).json({
          success: false,
          error: "Bet ID is required",
        });
        return;
      }

      const bet = await this.betRepository.findById(betId);

      if (!bet) {
        res.status(404).json({
          success: false,
          error: "Bet not found",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: bet,
      });
    } catch (error) {
      console.error("Error fetching bet:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch bet",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };
}
