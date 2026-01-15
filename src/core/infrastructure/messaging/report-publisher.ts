import { getRabbitMQChannel } from "./rabbitmq.connection";
import { ProfitabilityReport } from "../../domain/entities/profitability-report.entity";
import { WeeklyProfitabilityReport } from "../../domain/entities/weekly-profitability-report.entity";

const REPORTS_EXCHANGE = "reports-exchange";
const PROFITABILITY_ROUTING_KEY = "report.profitability";
const WEEKLY_ROUTING_KEY = "report.weekly";

export class ReportPublisher {
  private channel: any;
  private exchangeInitialized = false;

  async initialize(): Promise<void> {
    if (this.exchangeInitialized) return;

    this.channel = getRabbitMQChannel();

    await new Promise<void>((resolve, reject) => {
      this.channel.assertExchange(
        REPORTS_EXCHANGE,
        "topic",
        { durable: true },
        (err: Error | null) => {
          if (err) {
            console.error("❌ Failed to assert reports exchange:", err);
            reject(err);
          } else {
            this.exchangeInitialized = true;
            console.log("✅ Reports exchange initialized");
            resolve();
          }
        }
      );
    });
  }

  async publishProfitabilityReport(
    report: ProfitabilityReport
  ): Promise<boolean> {
    try {
      if (!this.exchangeInitialized) {
        await this.initialize();
      }

      const message = JSON.stringify(report);

      const ok: boolean = this.channel.publish(
        REPORTS_EXCHANGE,
        PROFITABILITY_ROUTING_KEY,
        Buffer.from(message),
        { persistent: true }
      );

      if (!ok) {
        console.warn(
          "⚠️ Profitability report publish returned false (write buffer full) for event",
          report.eventId
        );
      } else {
        console.log(
          `✅ Profitability report published for event ${report.eventId}`
        );
      }

      return true;
    } catch (error) {
      console.error("❌ Error publishing profitability report:", error);
      return false;
    }
  }

  async publishWeeklyReport(
    report: WeeklyProfitabilityReport
  ): Promise<boolean> {
    try {
      if (!this.exchangeInitialized) {
        await this.initialize();
      }

      const message = JSON.stringify(report);

      const ok: boolean = this.channel.publish(
        REPORTS_EXCHANGE,
        WEEKLY_ROUTING_KEY,
        Buffer.from(message),
        { persistent: true }
      );

      if (!ok) {
        console.warn(
          "⚠️ Weekly report publish returned false (write buffer full)"
        );
      } else {
        console.log("✅ Weekly profitability report published");
      }

      return true;
    } catch (error) {
      console.error("❌ Error publishing weekly report:", error);
      return false;
    }
  }
}
