import { Request, Response } from "express";
import { GenerateWeeklyReportUseCase } from "../../application/use-cases/generate-weekly-report.use-case";
import { WeeklyReportResponseDTO, ErrorResponseDTO } from "../dtos/reports.dto";

export class ReportsController {
  constructor(
    private readonly generateWeeklyReportUseCase: GenerateWeeklyReportUseCase
  ) {}

  async generateWeeklyReport(req: Request, res: Response): Promise<void> {
    try {
      const result = await this.generateWeeklyReportUseCase.execute();

      const responseDTO: WeeklyReportResponseDTO = {
        success: true,
        message:
          "Weekly profitability report generated and published to broker",
        data: {
          period: {
            start: result.report.weekStart,
            end: result.report.weekEnd,
          },
          events: {
            total: result.report.totalEvents,
            finished: result.report.finishedEvents,
            pending: result.report.pendingEvents,
          },
          bets: {
            total: result.report.totalBets,
            winning: result.report.winningBets,
          },
          financial: {
            totalReceived: result.report.totalReceived,
            totalPaid: result.report.totalPaid,
            profitability: result.report.profitability,
          },
          published: result.published,
          generatedAt: result.report.generatedAt,
        },
      };

      res.status(200).json(responseDTO);
    } catch (error) {
      this.handleError(error, res);
    }
  }

  private handleError(error: unknown, res: Response): void {
    const message = error instanceof Error ? error.message : "Unknown error";

    const errorResponse: ErrorResponseDTO = {
      success: false,
      error: "Failed to generate weekly profitability report",
      message,
    };

    res.status(500).json(errorResponse);
  }
}
