import amqp from "amqplib/callback_api";
import crypto from "crypto";
import { LSOConfig } from "../../config/config";

type Connection = any;
type Channel = any;

export class RabbitMQClient {
  private connection: Connection | null = null;
  private channel: Channel | null = null;
  private isConnecting = false;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 10;
  private readonly baseReconnectDelay = 2000;

  constructor(private readonly config: LSOConfig) {}

  async connect(): Promise<void> {
    if (this.isConnecting) {
      throw new Error("Connection attempt already in progress");
    }

    if (this.connection && this.channel) {
      return;
    }

    this.isConnecting = true;

    try {
      await this.attemptConnection();
      this.reconnectAttempts = 0;
      this.isConnecting = false;
    } catch (error) {
      this.isConnecting = false;
      throw error;
    }
  }

  private async attemptConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        console.log(
          `[RabbitMQ] Connecting to ${this.maskUrl(
            this.config.rabbitmq.url
          )}...`
        );

        amqp.connect(
          this.config.rabbitmq.url,
          (err: Error | null, conn: Connection) => {
            if (err) {
              console.error("[RabbitMQ] Connection error:", err);
              this.cleanup();
              return reject(err);
            }

            this.connection = conn;

            conn.on("error", (error: Error) => {
              console.error("[RabbitMQ] Connection error:", error.message);
              this.handleConnectionLoss();
            });

            conn.on("close", () => {
              console.warn("[RabbitMQ] Connection closed");
              this.handleConnectionLoss();
            });

            conn.createChannel((err2: Error | null, ch: Channel) => {
              if (err2) {
                console.error("[RabbitMQ] Channel creation error:", err2);
                this.cleanup();
                return reject(err2);
              }

              this.channel = ch;

              ch.on("error", (error: Error) => {
                console.error("[RabbitMQ] Channel error:", error.message);
              });

              ch.on("close", () => {
                console.warn("[RabbitMQ] Channel closed");
              });

              ch.assertExchange(
                this.config.rabbitmq.exchange,
                "topic",
                { durable: true },
                (err3: Error | null) => {
                  if (err3) {
                    console.error("[RabbitMQ] Exchange assertion error:", err3);
                    this.cleanup();
                    return reject(err3);
                  }

                  console.log(
                    `[RabbitMQ] Connected successfully to exchange: ${this.config.rabbitmq.exchange}`
                  );
                  resolve();
                }
              );
            });
          }
        );
      } catch (error) {
        this.cleanup();
        reject(error);
      }
    });
  }

  async publish(routingKey: string, message: object): Promise<boolean> {
    if (!this.channel) {
      throw new Error("Channel not initialized. Call connect() first.");
    }

    try {
      const signedMessage = this.attachSignature(message);
      const messageBuffer = Buffer.from(JSON.stringify(signedMessage));

      return this.channel.publish(
        this.config.rabbitmq.exchange,
        routingKey,
        messageBuffer,
        {
          persistent: true,
          contentType: "application/json",
          timestamp: Date.now(),
        }
      );
    } catch (error) {
      console.error("[RabbitMQ] Failed to publish message:", error);
      return false;
    }
  }

  private attachSignature(message: object): object {
    const messageId = this.computeMessageId();
    const signatureTimestamp = new Date().toISOString();
    const payloadToSign = {
      ...message,
      messageId,
      signatureTimestamp,
    };

    const signature = crypto
      .createHmac("sha256", this.config.security.signatureSecret)
      .update(JSON.stringify(payloadToSign))
      .digest("hex");

    return {
      ...payloadToSign,
      signature,
    };
  }

  private computeMessageId(): string {
    if (typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return crypto.randomBytes(16).toString("hex");
  }

  async reconnect(): Promise<void> {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      throw new Error(
        `Max reconnection attempts (${this.maxReconnectAttempts}) reached`
      );
    }

    this.reconnectAttempts++;
    const delay =
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

    console.log(
      `[RabbitMQ] Reconnection attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms...`
    );

    await this.sleep(delay);

    try {
      await this.connect();
      console.log("[RabbitMQ] Reconnected successfully");
    } catch (error) {
      console.error(
        "[RabbitMQ] Reconnection failed:",
        error instanceof Error ? error.message : "Unknown error"
      );
      await this.reconnect();
    }
  }

  private handleConnectionLoss(): void {
    this.cleanup();

    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      setTimeout(() => {
        this.reconnect().catch((error) => {
          console.error("[RabbitMQ] Fatal: Unable to reconnect:", error);
          process.exit(1);
        });
      }, 1000);
    } else {
      console.error("[RabbitMQ] Fatal: Max reconnection attempts exceeded");
      process.exit(1);
    }
  }

  isConnected(): boolean {
    return this.connection !== null && this.channel !== null;
  }

  async close(): Promise<void> {
    return new Promise((resolve) => {
      console.log("[RabbitMQ] Closing connection...");

      if (this.channel) {
        this.channel.close(() => {
          this.channel = null;
        });
      }

      if (this.connection) {
        this.connection.close(() => {
          this.connection = null;
          console.log("[RabbitMQ] Connection closed");
          resolve();
        });
      } else {
        this.cleanup();
        console.log("[RabbitMQ] Connection closed");
        resolve();
      }
    });
  }

  private cleanup(): void {
    this.connection = null;
    this.channel = null;
  }

  private maskUrl(url: string): string {
    return url.replace(/\/\/([^:]+):([^@]+)@/, "//$1:****@");
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
