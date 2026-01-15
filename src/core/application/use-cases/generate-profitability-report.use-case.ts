import { ProfitabilityReport } from "../../domain/entities/profitability-report.entity";
import { EventResultSummary } from "../../domain/entities/event-result.entity";
import { ReportPublisher } from "../../infrastructure/messaging/report-publisher";
import { getMySQLConnection } from "../../infrastructure/database/mysql.connection";
import { RowDataPacket } from "mysql2";

export class GenerateProfitabilityReportUseCase {
  constructor(private readonly reportPublisher: ReportPublisher) {}

  async execute(
    summary: EventResultSummary,
    submittedBy: string,
    submittedAt: Date
  ): Promise<{
    report: ProfitabilityReport;
    published: boolean;
  }> {
    const eventInfo = await this.getEventInfo(summary.eventId);

    const report: ProfitabilityReport = {
      eventId: summary.eventId,
      eventName: eventInfo?.eventName || `Evento ${summary.eventId}`,
      eventDate: eventInfo?.eventDate || new Date(),
      result: summary.result,
      homeGoals: summary.homeGoals,
      awayGoals: summary.awayGoals,
      totalBets: summary.totalBets,
      winningBets: summary.winnersCount,
      losingBets: summary.losersCount,
      totalReceived: summary.totalBetAmount,
      totalPaid: summary.totalPaidOut,
      profitability: summary.profitability,
      submittedBy,
      submittedAt,
      reportGeneratedAt: new Date(),
    };

    console.log(
      `📊 Generating profitability report for event ${summary.eventId}`
    );
    console.log(`   - Total Bets: ${report.totalBets}`);
    console.log(`   - Winners: ${report.winningBets}`);
    console.log(`   - Total Received: $${report.totalReceived}`);
    console.log(`   - Total Paid: $${report.totalPaid}`);
    console.log(`   - Profitability: ${report.profitability}%`);

    const published = await this.reportPublisher.publishProfitabilityReport(
      report
    );

    return {
      report,
      published,
    };
  }

  private async getEventInfo(
    eventId: string
  ): Promise<{ eventName: string; eventDate: Date } | null> {
    try {
      const connection = getMySQLConnection();

      const [rows] = await connection.execute<RowDataPacket[]>(
        "SELECT home_team, away_team, event_date FROM events WHERE id = ?",
        [eventId]
      );

      if (rows.length === 0) {
        console.warn(`⚠️ Event ${eventId} not found in events table`);
        return null;
      }

      const event = rows[0] as {
        home_team: string;
        away_team: string;
        event_date: Date;
      };
      return {
        eventName: `${event.home_team} vs ${event.away_team}`,
        eventDate: new Date(event.event_date),
      };
    } catch (error) {
      console.error("Error fetching event info:", error);
      return null;
    }
  }
}
