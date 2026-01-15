import { Request, Response } from "express";
import { SubmitEventResultUseCase } from "../../application/use-cases/submit-event-result.use-case";
import {
  SubmitResultRequestDTO,
  SubmitResultResponseDTO,
  ErrorResponseDTO,
  EventResultSummaryDTO,
} from "../dtos/results.dto";
import { EventResultSummary } from "../../domain/entities/event-result.entity";

export class ResultsController {
  constructor(
    private readonly submitEventResultUseCase: SubmitEventResultUseCase
  ) {}

  submitResult = async (req: Request, res: Response): Promise<void> => {
    try {
      const { eventId } = req.params;
      const requestBody = req.body as SubmitResultRequestDTO;
      const submittedBy = (req as any).coreUser?.userId;

      if (!eventId) {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          error: "eventId is required",
        };
        res.status(400).json(errorResponse);
        return;
      }

      if (!submittedBy) {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          error: "Authentication required",
        };
        res.status(401).json(errorResponse);
        return;
      }

      if (
        typeof requestBody.homeGoals !== "number" ||
        typeof requestBody.awayGoals !== "number"
      ) {
        const errorResponse: ErrorResponseDTO = {
          success: false,
          error: "homeGoals and awayGoals must be numbers",
        };
        res.status(400).json(errorResponse);
        return;
      }

      const summary = await this.submitEventResultUseCase.execute({
        eventId,
        homeGoals: requestBody.homeGoals,
        awayGoals: requestBody.awayGoals,
        submittedBy,
      });

      const responseDTO: SubmitResultResponseDTO = {
        success: true,
        message: "Event result submitted and bets settled successfully",
        data: this.mapToEventResultSummaryDTO(summary),
      };

      res.status(200).json(responseDTO);
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private mapToEventResultSummaryDTO(
    summary: EventResultSummary
  ): EventResultSummaryDTO {
    return {
      eventId: summary.eventId,
      homeGoals: summary.homeGoals,
      awayGoals: summary.awayGoals,
      result: summary.result,
      totalBets: summary.totalBets,
      totalBetAmount: summary.totalBetAmount,
      totalPaidOut: summary.totalPaidOut,
      profitability: summary.profitability,
      winnersCount: summary.winnersCount,
      losersCount: summary.losersCount,
      winners: summary.winners,
    };
  }

  private handleError(error: unknown, res: Response): void {
    const message = error instanceof Error ? error.message : "Unknown error";

    let statusCode = 500;
    if (message.includes("already has a result")) {
      statusCode = 409;
    } else if (
      message.includes("cannot be negative") ||
      message.includes("not found")
    ) {
      statusCode = 400;
    }

    const errorResponse: ErrorResponseDTO = {
      success: false,
      error: message,
    };

    res.status(statusCode).json(errorResponse);
  }
}
