import { IEventResultRepository } from "../../domain/repositories/event-result.repository.interface";
import { IBetRepository } from "../../domain/repositories/bet.repository.interface";
import { WeeklyProfitabilityReport } from "../../domain/entities/weekly-profitability-report.entity";
import { ReportPublisher } from "../../infrastructure/messaging/report-publisher";

export class GenerateWeeklyReportUseCase {
  constructor(
    private readonly eventResultRepository: IEventResultRepository,
    private readonly betRepository: IBetRepository,
    private readonly reportPublisher: ReportPublisher
  ) {}

  async execute(): Promise<{
    success: boolean;
    report: WeeklyProfitabilityReport;
    published: boolean;
  }> {
    console.log("📊 Generating weekly profitability report...");

    const weekEnd = new Date();
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);

    console.log(
      `📅 Period: ${weekStart.toISOString()} to ${weekEnd.toISOString()}`
    );

    const totalEvents = await this.eventResultRepository.countByDateRange(
      weekStart,
      weekEnd
    );
    const finishedEvents =
      await this.eventResultRepository.countFinishedByDateRange(
        weekStart,
        weekEnd
      );
    const pendingEvents = totalEvents - finishedEvents;

    console.log(
      `📊 Events: ${totalEvents} total, ${finishedEvents} finished, ${pendingEvents} pending`
    );

    const betsData = await this.betRepository.getAggregatedData(
      weekStart,
      weekEnd
    );

    console.log(
      `🎲 Bets: ${betsData.totalBets} total, ${betsData.winningBets} winning`
    );
    console.log(
      `💰 Financial: Received $${betsData.totalReceived}, Paid $${betsData.totalPaid}`
    );

    const profitability =
      betsData.totalReceived > 0
        ? ((betsData.totalReceived - betsData.totalPaid) /
            betsData.totalReceived) *
          100
        : 0;

    console.log(`📈 Profitability: ${profitability.toFixed(2)}%`);

    const report = new WeeklyProfitabilityReport(
      weekStart,
      weekEnd,
      totalEvents,
      finishedEvents,
      pendingEvents,
      betsData.totalBets,
      betsData.winningBets,
      betsData.totalReceived,
      betsData.totalPaid,
      profitability,
      new Date()
    );

    const published = await this.reportPublisher.publishWeeklyReport(report);

    console.log("✅ Weekly report generation completed");

    return {
      success: true,
      report,
      published,
    };
  }
}
