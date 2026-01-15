import { PlaceBetService } from "../../application/services/place-bet.service";
import { connectRabbitMQ } from "./rabbitmq.connection";
import { config } from "../../config/env";
import crypto from "crypto";

const BET_COMMANDS_EXCHANGE =
  process.env.RABBITMQ_BET_COMMANDS_EXCHANGE || "wlsb.bet.commands";
const BET_COMMANDS_QUEUE =
  process.env.RABBITMQ_BET_COMMANDS_QUEUE || "core.bet-commands";
const BET_COMMANDS_ROUTING_KEY =
  process.env.RABBITMQ_BET_COMMANDS_ROUTING_KEY || "bet.place";

export const startBetCommandsConsumer = async (
  placeBetService: PlaceBetService
): Promise<void> => {
  const channel = await connectRabbitMQ();
  const secret = config.security.messageSecret;

  await new Promise<void>((resolve, reject) => {
    channel.assertExchange(
      BET_COMMANDS_EXCHANGE,
      "topic",
      { durable: true },
      (err: Error | null) => {
        if (err) return reject(err);
        resolve();
      }
    );
  });

  await new Promise<void>((resolve, reject) => {
    channel.assertQueue(
      BET_COMMANDS_QUEUE,
      { durable: true },
      (err: Error | null) => {
        if (err) return reject(err);
        resolve();
      }
    );
  });

  await new Promise<void>((resolve, reject) => {
    channel.bindQueue(
      BET_COMMANDS_QUEUE,
      BET_COMMANDS_EXCHANGE,
      BET_COMMANDS_ROUTING_KEY,
      {},
      (err: Error | null) => {
        if (err) return reject(err);
        resolve();
      }
    );
  });

  console.log(
    `✅ Bet commands consumer listening on ${BET_COMMANDS_QUEUE} (${BET_COMMANDS_ROUTING_KEY})`
  );

  channel.consume(
    BET_COMMANDS_QUEUE,
    async (msg: any) => {
      if (!msg) return;

      try {
        const content = msg.content.toString();
        const envelope = JSON.parse(content);
        const payload = envelope?.payload;
        const signature = envelope?.signature;

        if (!payload || !signature) {
          console.warn("⚠️ [bet.place] Invalid envelope", envelope);
          channel.ack(msg);
          return;
        }

        const expected = crypto
          .createHmac("sha256", secret)
          .update(JSON.stringify(payload))
          .digest("hex");

        if (expected !== signature) {
          console.warn("⚠️ [bet.place] Signature mismatch, dropping message");
          channel.ack(msg);
          return;
        }

        const { requestId, userId, eventId, betType, amount } = payload;

        if (!userId || !eventId || !betType || !amount) {
          console.warn("⚠️ [bet.place] Invalid message payload", payload);
          channel.ack(msg);
          return;
        }

        const bet = await placeBetService.execute({
          requestId,
          userId,
          eventId,
          betType,
          amount: Number(amount),
        });

        console.log(
          `✅ [bet.place] processed bet ${bet.id} for user ${bet.userId}`
        );
        channel.ack(msg);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        const nonRetryable =
          message.includes("Insufficient balance") ||
          message.includes("Missing required fields") ||
          message.includes("Invalid") ||
          message.includes("Odds not available") ||
          message.includes("Cannot bet") ||
          message.includes("Event not found") ||
          message.includes("Bet amount must be positive");

        if (nonRetryable) {
          console.warn(
            `⚠️ [bet.place] Dropping message (non-retryable): ${message}`
          );
          channel.ack(msg);
        } else {
          console.error(
            `❌ [bet.place] Error processing message, will requeue: ${message}`
          );
          channel.nack(msg, false, true);
        }
      }
    },
    { noAck: false }
  );
};
