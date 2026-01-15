import {
  connectRabbitMQ,
  closeRabbitMQ,
} from "../infrastructure/messaging/rabbitmq.connection";
import { ProcessLSOEventUseCase } from "../application/use-cases/process-lso-event.use-case";
import { UpdateEventOddsUseCase } from "../application/use-cases/update-event-odds.use-case";
import { CriteriaService } from "../application/services/criteria.service";
import { MySQLEventCriterionRepository } from "../infrastructure/repositories/event-criterion.repository.mysql";
import { MySQLEventRepository } from "../infrastructure/repositories/event.repository.mysql";
import { NumericComparisonStrategy } from "../application/strategies/numeric-comparison.strategy";
import { StringInclusionStrategy } from "../application/strategies/string-inclusion.strategy";
import { BooleanMatchStrategy } from "../application/strategies/boolean-match.strategy";
import { LeagueFilterStrategy } from "../application/strategies/league-filter.strategy";
import { OddsFilterStrategy } from "../application/strategies/odds-filter.strategy";
import { EventCacheService } from "../infrastructure/cache/event-cache.service";
import * as dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const EXCHANGE_NAME = "lso-events-exchange";
const EVENTS_QUEUE_NAME = "core-events-queue";
const DIVIDENDS_QUEUE_NAME = "core-dividends-queue";
const EVENT_CREATED_ROUTING_KEY = "event.created";
const DIVIDEND_UPDATE_ROUTING_KEY = "dividend.update";
const SIGNATURE_SECRET = process.env.LSO_CORE_SIGNATURE_SECRET;

if (!SIGNATURE_SECRET) {
  throw new Error(
    "LSO_CORE_SIGNATURE_SECRET is required for LSO message signature verification"
  );
}


class EventWorker {
  private processLSOEventUseCase: ProcessLSOEventUseCase;
  private updateEventOddsUseCase: UpdateEventOddsUseCase;

  constructor() {
    const eventCriterionRepository = new MySQLEventCriterionRepository();
    const eventRepository = new MySQLEventRepository();
    const cacheService = new EventCacheService();
    const strategies = [
      new NumericComparisonStrategy(),
      new StringInclusionStrategy(),
      new BooleanMatchStrategy(),
      new LeagueFilterStrategy(),
      new OddsFilterStrategy(),
    ];

    const criteriaService = new CriteriaService(
      eventCriterionRepository,
      strategies
    );

    
    this.processLSOEventUseCase = new ProcessLSOEventUseCase(
      criteriaService,
      eventRepository,
      cacheService
    );

    this.updateEventOddsUseCase = new UpdateEventOddsUseCase(
      eventRepository,
      cacheService
    );
  }

  async start() {
    try {
      console.log("🚀 Starting Event Worker...");

      const channel = await connectRabbitMQ();

      
      await new Promise<void>((resolve, reject) => {
        channel.assertExchange(
          EXCHANGE_NAME,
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
          EVENTS_QUEUE_NAME,
          { durable: true },
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      await new Promise<void>((resolve, reject) => {
        channel.bindQueue(
          EVENTS_QUEUE_NAME,
          EXCHANGE_NAME,
          EVENT_CREATED_ROUTING_KEY,
          {},
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      
      await new Promise<void>((resolve, reject) => {
        channel.assertQueue(
          DIVIDENDS_QUEUE_NAME,
          { durable: true },
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      await new Promise<void>((resolve, reject) => {
        channel.bindQueue(
          DIVIDENDS_QUEUE_NAME,
          EXCHANGE_NAME,
          DIVIDEND_UPDATE_ROUTING_KEY,
          {},
          (err: Error | null) => {
            if (err) reject(err);
            else resolve();
          }
        );
      });

      console.log(`✅ Worker listening on queues:`);
      console.log(`   - ${EVENTS_QUEUE_NAME} (${EVENT_CREATED_ROUTING_KEY})`);
      console.log(
        `   - ${DIVIDENDS_QUEUE_NAME} (${DIVIDEND_UPDATE_ROUTING_KEY})`
      );
      console.log(`📡 Waiting for messages from LSO...`);

      await channel.consume(
        EVENTS_QUEUE_NAME,
        async (msg: any) => {
          if (!msg) return;

          try {
            const content = msg.content.toString();
            const message = JSON.parse(content);
            if (!verifyLSOMessageSignature(message)) {
              console.error(
                "⚠️ [EVENT] Invalid signature, dropping message:",
                message?.messageId ?? "<unknown>"
              );
              channel.ack(msg);
              return;
            }

            const eventData = message.event || message;

            const event = {
              eventId: eventData.eventId,
              homeTeam: eventData.homeTeam,
              awayTeam: eventData.awayTeam,
              league: eventData.league,
              startTime: eventData.startTime,
              status: eventData.status,
              homeOdds: eventData.homeOdd || eventData.dividends?.homeOdds,
              drawOdds: eventData.drawOdd || eventData.dividends?.drawOdds,
              awayOdds: eventData.awayOdd || eventData.dividends?.awayOdds,
            };

            console.log(
              `📥 [EVENT] ${event.eventId} - ${event.homeTeam} vs ${event.awayTeam}`
            );

            const result = await this.processLSOEventUseCase.execute(event);

            if (result.stored) {
              console.log(`✅ Event ${result.eventId} processed and stored`);
              channel.ack(msg);
            } else if (!result.accepted) {
              console.warn(
                `⚠️ Event ${result.eventId} rejected:`,
                result.failedCriteria
              );
              channel.ack(msg);
            } else {
              console.error(
                `❌ Event ${result.eventId} failed to store:`,
                result.error
              );
              channel.nack(msg, false, true);
            }
          } catch (error) {
            console.error("❌ Error processing event message:", error);
            channel.nack(msg, false, false);
          }
        },
        { noAck: false }
      );

      await channel.consume(
        DIVIDENDS_QUEUE_NAME,
        async (msg: any) => {
          if (!msg) return;

          try {
            const content = msg.content.toString();
            const message = JSON.parse(content);
            if (!verifyLSOMessageSignature(message)) {
              console.error(
                "⚠️ [DIVIDEND] Invalid signature, dropping message:",
                message?.messageId ?? message?.eventId ?? "<unknown>"
              );
              channel.ack(msg);
              return;
            }

            const { eventId, updates, status } = message;

            console.log(
              `💰 [DIVIDEND] ${eventId} - H:${updates.homeOdds.toFixed(
                2
              )} D:${updates.drawOdds.toFixed(2)} A:${updates.awayOdds.toFixed(
                2
              )}`
            );

            const result = await this.updateEventOddsUseCase.execute({
              eventId,
              homeOdds: updates.homeOdds,
              drawOdds: updates.drawOdds,
              awayOdds: updates.awayOdds,
              status: status,
            });

            if (result.success) {
              console.log(`✅ Odds updated for event ${result.eventId}`);
              channel.ack(msg);
            } else {
              console.error(
                `❌ Failed to update odds for event ${result.eventId}:`,
                result.error
              );

              const nonRetryable =
                result.error?.startsWith("Cannot update odds for") ||
                result.error === "Event not found";

              if (nonRetryable) {
                channel.ack(msg);
              } else {
                channel.nack(msg, false, true);
              }
            }
          } catch (error) {
            console.error("❌ Error processing dividend update:", error);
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

function verifyLSOMessageSignature(message: any): boolean {
  if (!message || typeof message !== "object") {
    return false;
  }

  const signature = message.signature;
  if (!signature || typeof signature !== "string") {
    return false;
  }

  const { signature: _, ...rest } = message;
  const payloadToVerify = {
    ...rest,
    messageId: message.messageId,
    signatureTimestamp: message.signatureTimestamp,
  };

  const expectedSignature = crypto
    .createHmac("sha256", process.env.LSO_CORE_SIGNATURE_SECRET as string)
    .update(JSON.stringify(payloadToVerify))
    .digest("hex");

  try {
    const receivedBuffer = Buffer.from(signature, "hex");
    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (receivedBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
  } catch (error) {
    return false;
  }
}

const worker = new EventWorker();
worker.start().catch((error) => {
  console.error("❌ Fatal error:", error);
  process.exit(1);
});
