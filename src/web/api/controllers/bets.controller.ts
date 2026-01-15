import { Request, Response } from "express";
import { ICoreClient } from "../../domain/interfaces/core-client.interface";
import { BetCommandPublisher } from "../../infrastructure/messaging/bet-command.publisher";
import { randomUUID } from "crypto";

export class BetsController {
  constructor(
    private coreClient: ICoreClient,
    private betCommandPublisher: BetCommandPublisher
  ) {}

  placeBet = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: "Unauthorized",
        });
        return;
      }

      const { eventId, betType, amount } = req.body;
      const numericAmount = Number(amount);

      if (!eventId || !betType || amount == null) {
        res.status(400).json({
          success: false,
          error: "Missing required fields: eventId, betType, amount",
        });
        return;
      }

      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        res.status(400).json({
          success: false,
          error: "Bet amount must be positive",
        });
        return;
      }

      const requestId = randomUUID();

      const published = await this.betCommandPublisher.publishPlaceBet({
        requestId,
        userId,
        eventId,
        betType,
        amount: numericAmount,
      });

      if (!published) {
        res.status(503).json({
          success: false,
          error: "Failed to queue bet",
        });
        return;
      }

      res.status(202).json({
        success: true,
        data: {
          requestId,
          status: "queued",
        },
        message: "Bet queued for processing",
      });
    } catch (error) {
      console.error("Error queuing bet:", error);
      res.status(500).json({
        success: false,
        error: "Failed to queue bet",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  getBetStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const betId = req.params.id;

      if (!betId) {
        res.status(400).json({
          success: false,
          error: "Bet ID is required",
        });
        return;
      }

      const bet = await this.coreClient.getBetById(betId);

      if (!bet) {
        res.status(404).json({
          success: false,
          error: "Bet not found",
        });
        return;
      }

      const userId = (req as any).user?.userId;
      if (userId && bet.userId && bet.userId !== userId) {
        res.status(403).json({
          success: false,
          error: "Forbidden",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: bet,
      });
    } catch (error) {
      console.error("Error fetching bet status:", error);
      res.status(500).json({
        success: false,
        error: "Failed to fetch bet status",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  getUserBets = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user?.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: "Unauthorized",
        });
        return;
      }

      const { status, limit, offset } = req.query;

      const filters: {
        status?: string;
        limit?: number;
        offset?: number;
      } = {};

      if (status) filters.status = status as string;
      if (limit) filters.limit = parseInt(limit as string);
      if (offset) filters.offset = parseInt(offset as string);

      const bets = await this.coreClient.getUserBets(userId, filters);

      res.status(200).json({
        success: true,
        data: bets,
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
}
