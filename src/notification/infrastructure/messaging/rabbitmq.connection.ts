import amqp from "amqplib/callback_api";
import { maskRabbitMQUrl } from "./rabbitmq.helpers";

type Connection = any;
type Channel = any;

let connection: Connection | null = null;
let channel: Channel | null = null;
let isShuttingDown = false;

const cleanup = () => {
  connection = null;
  channel = null;
};

export const connectRabbitMQ = async (): Promise<Channel> => {
  if (channel && connection) {
    return Promise.resolve(channel);
  }

  return new Promise((resolve, reject) => {
    try {
      const url = process.env.RABBITMQ_URL || "amqp://localhost:5672";

      console.log(
        `[RabbitMQ] Connecting to ${maskRabbitMQUrl(
          url
        )} from Notification service...`
      );

      amqp.connect(url, (err: Error | null, conn: Connection) => {
        if (err) {
          console.error("❌ Failed to connect to RabbitMQ:", err);
          return reject(err);
        }

        connection = conn;

        connection.on("error", (error: Error) => {
          console.error("❌ RabbitMQ connection error:", error);

          if (!isShuttingDown) {
            cleanup();
            console.error(
              "❌ RabbitMQ connection lost. Exiting so container/supervisor can restart Notification service."
            );
            process.exit(1);
          } else {
            cleanup();
          }
        });

        connection.on("close", () => {
          console.warn("⚠️ RabbitMQ connection closed");

          if (!isShuttingDown) {
            cleanup();
            console.error(
              "❌ RabbitMQ connection closed unexpectedly. Exiting so container/supervisor can restart Notification service."
            );
            process.exit(1);
          } else {
            cleanup();
          }
        });

        connection.createChannel((err2: Error | null, ch: Channel) => {
          if (err2) {
            console.error("❌ Failed to create channel:", err2);
            return reject(err2);
          }

          channel = ch;
          console.log("✅ Notification Service: RabbitMQ connected");
          resolve(channel);
        });
      });
    } catch (error) {
      console.error("❌ Failed to connect to RabbitMQ:", error);
      reject(error);
    }
  });
};

export const getRabbitMQChannel = (): Channel => {
  if (!channel) {
    throw new Error(
      "RabbitMQ channel not initialized. Call connectRabbitMQ first."
    );
  }
  return channel;
};

export const closeRabbitMQ = async (): Promise<void> => {
  return new Promise((resolve) => {
    try {
      isShuttingDown = true;

      if (channel) {
        channel.close(() => {
          channel = null;
        });
      }
      if (connection) {
        connection.close(() => {
          connection = null;
          console.log("✅ RabbitMQ connection closed gracefully");
          resolve();
        });
      } else {
        resolve();
      }
    } catch (error) {
      console.error("❌ Error closing RabbitMQ connection:", error);
      resolve();
    }
  });
};
