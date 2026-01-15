import { getRabbitMQChannel } from "./rabbitmq.connection";

const EVENTS_EXCHANGE = "wlsb.events";
const BET_PLACED_ROUTING_KEY = "bet.placed";

export interface BetPlacedEventPayload {
  id: string;
  userId: string;
  eventId: string;
  betType: string;
  amount: number;
  odds: number;
  potentialPayout: number;
}

export class BetEventsPublisher {
  private channel: any;
  private exchangeInitialized = false;

  private async initialize(): Promise<void> {
    if (this.exchangeInitialized) return;

    this.channel = getRabbitMQChannel();

    await new Promise<void>((resolve, reject) => {
      this.channel.assertExchange(
        EVENTS_EXCHANGE,
        "topic",
        { durable: true },
        (err: Error | null) => {
          if (err) {
            console.error(
              "❌ Failed to assert bet events exchange:",
              err
            );
            reject(err);
          } else {
            this.exchangeInitialized = true;
            console.log("✅ Bet events exchange initialized");
            resolve();
          }
        }
      );
    });
  }

  async publishBetPlaced(bet: BetPlacedEventPayload): Promise<boolean> {
    try {
      if (!this.exchangeInitialized) {
        await this.initialize();
      }

      const event = {
        type: "bet.placed",
        timestamp: new Date().toISOString(),
        data: {
          betId: bet.id,
          userId: bet.userId,
          eventId: bet.eventId,
          betType: bet.betType,
          amount: bet.amount,
          odds: bet.odds,
          potentialPayout: bet.potentialPayout,
        },
      };

      const message = Buffer.from(JSON.stringify(event));

      const ok: boolean = this.channel.publish(
        EVENTS_EXCHANGE,
        BET_PLACED_ROUTING_KEY,
        message,
        { persistent: true }
      );

      if (!ok) {
        console.warn(
          "⚠️ bet.placed publish returned false (write buffer full) for bet",
          bet.id
        );
      } else {
        console.log(`✅ Event published: bet.placed for bet ${bet.id}`);
      }

      return true;
    } catch (error) {
      console.error("❌ Error publishing bet.placed event:", error);
      return false;
    }
  }
}
