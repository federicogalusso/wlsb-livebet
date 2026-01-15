import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "../infrastructure/messaging/rabbitmq.connection";
import { NotificationService } from "../application/services/notification.service";
import { SlackNotificationChannel } from "../infrastructure/channels/slack-channel";
import { ProfitabilityReport } from "../domain/entities/profitability-report.entity";
import { WeeklyProfitabilityReport } from "../domain/entities/weekly-profitability-report.entity";
import * as dotenv from "dotenv";

dotenv.config();

const REPORTS_EXCHANGE = "reports-exchange";
const EVENTS_EXCHANGE = "wlsb.events";
const NOTIFICATION_QUEUE = "notification-reports-queue";
const BETS_QUEUE = "notification-bets-queue";
const PROFITABILITY_ROUTING_KEY = "report.profitability";
const WEEKLY_ROUTING_KEY = "report.weekly";
const BET_PLACED_ROUTING_KEY = "bet.placed";


class NotificationWorker {
  private notificationService: NotificationService;
  private slackChannel: SlackNotificationChannel;

  constructor() {
    this.slackChannel = new SlackNotificationChannel();
    this.notificationService = new NotificationService([this.slackChannel]);
  }

  async start() {
    try {
      console.log("🚀 Starting Notification Worker...");

      const channel = await connectRabbitMQ();

      
      await new Promise<void>((resolve, reject) => {
        channel.assertExchange(
          REPORTS_EXCHANGE,
          "topic",
          { durable: true },
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      
      await new Promise<void>((resolve, reject) => {
        channel.assertExchange(
          EVENTS_EXCHANGE,
          "topic",
          { durable: true },
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      
      await new Promise<void>((resolve, reject) => {
        channel.assertQueue(
          NOTIFICATION_QUEUE,
          { durable: true },
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      
      await new Promise<void>((resolve, reject) => {
        channel.assertQueue(
          BETS_QUEUE,
          { durable: true },
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      
      await new Promise<void>((resolve, reject) => {
        channel.bindQueue(
          NOTIFICATION_QUEUE,
          REPORTS_EXCHANGE,
          PROFITABILITY_ROUTING_KEY,
          {},
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      await new Promise<void>((resolve, reject) => {
        channel.bindQueue(
          NOTIFICATION_QUEUE,
          REPORTS_EXCHANGE,
          WEEKLY_ROUTING_KEY,
          {},
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      
      await new Promise<void>((resolve, reject) => {
        channel.bindQueue(
          BETS_QUEUE,
          EVENTS_EXCHANGE,
          BET_PLACED_ROUTING_KEY,
          {},
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      console.log(`✅ Worker listening on queues:`);
      console.log(`   - ${NOTIFICATION_QUEUE} (reports)`);
      console.log(`   - ${BETS_QUEUE} (bet events)`);
      console.log(`📡 Waiting for messages from Core...`);
      await channel.consume(
        NOTIFICATION_QUEUE,
        async (msg: any) => {
          if (!msg) return;

          try {
            const content = msg.content.toString();
            const report = JSON.parse(content);
            const routingKey = msg.fields.routingKey;

            console.log(`📥 Received report: ${routingKey}`);

            if (routingKey === PROFITABILITY_ROUTING_KEY) {
              const profitabilityReport = report as ProfitabilityReport;
              await this.notificationService.sendProfitabilityReport(
                profitabilityReport
              );
              console.log(
                `✅ Profitability report processed for event ${profitabilityReport.eventId}`
              );
            } else if (routingKey === WEEKLY_ROUTING_KEY) {
              const weeklyReport = report as WeeklyProfitabilityReport;
              await this.notificationService.sendWeeklyReport(weeklyReport);
              console.log(`✅ Weekly report processed`);
            }

            channel.ack(msg);
          } catch (error) {
            console.error("❌ Error processing message:", error);
            channel.nack(msg, false, false);
          }
        },
        { noAck: false }
      );

      await channel.consume(
        BETS_QUEUE,
        async (msg: any) => {
          if (!msg) return;

          try {
            const content = msg.content.toString();
            const eventData = JSON.parse(content);
            const routingKey = msg.fields.routingKey;

            console.log(`📥 Received bet event: ${routingKey}`);

            if (routingKey === BET_PLACED_ROUTING_KEY) {
              const bet = {
                id: eventData.data?.betId || eventData.betId,
                userId: eventData.data?.userId || eventData.userId,
                eventId: eventData.data?.eventId || eventData.eventId,
                betType: eventData.data?.betType || eventData.betType,
                amount: eventData.data?.amount || eventData.amount,
                odds: eventData.data?.odds || eventData.odds,
                potentialPayout: eventData.data?.potentialPayout || eventData.potentialPayout,
                timestamp: eventData.timestamp || new Date().toISOString(),
              };
              
              await this.slackChannel.sendBetPlacedNotification(bet);
              console.log(`✅ Bet notification processed for bet ${bet.id}`);
            }

            channel.ack(msg);
          } catch (error) {
            console.error("❌ Error processing bet event:", error);
            channel.nack(msg, false, false);
          }
        },
        { noAck: false }
      );

      process.on("SIGINT", async () => {
        console.log("\n⚠️ Shutting down gracefully...");
        await closeRabbitMQ();
        process.exit(0);
      });

      process.on("SIGTERM", async () => {
        console.log("\n⚠️ Shutting down gracefully...");
        await closeRabbitMQ();
        process.exit(0);
      });
    } catch (error) {
      console.error("❌ Failed to start worker:", error);
      process.exit(1);
    }
  }
}

const worker = new NotificationWorker();
worker.start().catch((error) => {
  console.error("❌ Fatal error:", error);
  process.exit(1);
});
