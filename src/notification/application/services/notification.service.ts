import { INotificationChannel } from "../../domain/interfaces/notification-channel.interface";
import { ProfitabilityReport } from "../../domain/entities/profitability-report.entity";
import { WeeklyProfitabilityReport } from "../../domain/entities/weekly-profitability-report.entity";

export interface NotificationResult {
  sent: string[];
  failed: string[];
  totalChannels: number;
  successRate: number;
}

export class NotificationService {
  private channels: INotificationChannel[];

  constructor(channels: INotificationChannel[]) {
    this.channels = channels;
  }

  async sendProfitabilityReport(
    report: ProfitabilityReport
  ): Promise<NotificationResult> {
    const sent: string[] = [];
    const failed: string[] = [];
    const enabledChannels = this.channels.filter((channel) =>
      channel.isEnabled()
    );

    if (enabledChannels.length === 0) {
      console.warn("⚠️ No notification channels are enabled");
      return {
        sent,
        failed,
        totalChannels: 0,
        successRate: 0,
      };
    }

    console.log(
      `📤 Sending profitability report to ${enabledChannels.length} channel(s)...`
    );

    await Promise.allSettled(
      enabledChannels.map(async (channel) => {
        try {
          const success = await channel.send(report);
          if (success) {
            sent.push(channel.name);
            console.log(
              `✅ Report sent successfully to ${channel.name}`
            );
          } else {
            failed.push(channel.name);
            console.error(
              `❌ Failed to send report to ${channel.name}`
            );
          }
        } catch (error) {
          failed.push(channel.name);
          console.error(
            `❌ Error sending report to ${channel.name}:`,
            error
          );
        }
      })
    );

    const totalChannels = enabledChannels.length;
    const successRate =
      totalChannels > 0 ? (sent.length / totalChannels) * 100 : 0;

    console.log(
      `📊 Notification summary: ${sent.length}/${totalChannels} channels successful (${successRate.toFixed(
        1
      )}%)`
    );

    return {
      sent,
      failed,
      totalChannels,
      successRate,
    };
  }

  async sendWeeklyReport(
    report: WeeklyProfitabilityReport
  ): Promise<NotificationResult> {
    const sent: string[] = [];
    const failed: string[] = [];
    const enabledChannels = this.channels.filter((channel) =>
      channel.isEnabled()
    );

    if (enabledChannels.length === 0) {
      console.warn("⚠️ No notification channels are enabled");
      return {
        sent,
        failed,
        totalChannels: 0,
        successRate: 0,
      };
    }

    console.log(
      `📤 Sending weekly profitability report to ${enabledChannels.length} channel(s)...`
    );

    await Promise.allSettled(
      enabledChannels.map(async (channel) => {
        try {
          const success = await channel.sendWeeklyReport(report);
          if (success) {
            sent.push(channel.name);
            console.log(
              `✅ Weekly report sent successfully to ${channel.name}`
            );
          } else {
            failed.push(channel.name);
            console.error(
              `❌ Failed to send weekly report to ${channel.name}`
            );
          }
        } catch (error) {
          failed.push(channel.name);
          console.error(
            `❌ Error sending weekly report to ${channel.name}:`,
            error
          );
        }
      })
    );

    const totalChannels = enabledChannels.length;
    const successRate =
      totalChannels > 0 ? (sent.length / totalChannels) * 100 : 0;

    console.log(
      `📊 Weekly notification summary: ${sent.length}/${totalChannels} channels successful (${successRate.toFixed(
        1
      )}%)`
    );

    return {
      sent,
      failed,
      totalChannels,
      successRate,
    };
  }

  getRegisteredChannels(): string[] {
    return this.channels.map((channel) => channel.name);
  }

  getEnabledChannels(): string[] {
    return this.channels
      .filter((channel) => channel.isEnabled())
      .map((channel) => channel.name);
  }
}
