import { connectRabbitMQ, getRabbitMQChannel } from "./rabbitmq.connection";
import { config } from "../../config/env";
import crypto from "crypto";

export interface PlaceBetCommand {
  requestId: string;
  userId: string;
  eventId: string;
  betType: string;
  amount: number;
  requestedAt?: string;
}

export class BetCommandPublisher {
  private exchange = config.rabbitmq.betCommandsExchange;
  private routingKey = config.rabbitmq.betCommandsRoutingKey;
  private exchangeInitialized = false;
  private secret = config.security.messageSecret;

  private async initialize(): Promise<void> {
    if (this.exchangeInitialized) return;

    const channel = await connectRabbitMQ();

    await new Promise<void>((resolve, reject) => {
      channel.assertExchange(
        this.exchange,
        "topic",
        { durable: true },
        (err: Error | null) => {
          if (err) return reject(err);
          this.exchangeInitialized = true;
          resolve();
        }
      );
    });
  }

  async publishPlaceBet(command: PlaceBetCommand): Promise<boolean> {
    await this.initialize();

    const channel = getRabbitMQChannel();
    const payload = {
      type: "bet.place",
      requestedAt: command.requestedAt || new Date().toISOString(),
      ...command,
    };

    const payloadString = JSON.stringify(payload);
    const signature = crypto
      .createHmac("sha256", this.secret)
      .update(payloadString)
      .digest("hex");

    const envelope = {
      signature,
      payload,
    };

    const buffer = Buffer.from(JSON.stringify(envelope));

    const ok: boolean = channel.publish(
      this.exchange,
      this.routingKey,
      buffer,
      { persistent: true, contentType: "application/json" }
    );

    if (!ok) {
      console.warn(
        "⚠️ bet.place publish returned false (write buffer full) for request",
        command.requestId
      );
    } else {
      console.log(`✅ bet.place queued (${command.requestId})`);
    }

    return ok;
  }
}
