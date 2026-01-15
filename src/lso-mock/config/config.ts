import * as dotenv from "dotenv";

dotenv.config();

export interface LSOConfig {
  rabbitmq: {
    url: string;
    exchange: string;
    routingKey: string;
  };
  security: {
    signatureSecret: string;
  };
  publishing: {
    intervalMs: number;
  };
  environment: string;
}

function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnvVarAsNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) {
    return defaultValue;
  }
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a valid number`);
  }
  return parsed;
}

export function loadConfig(): LSOConfig {
  const config: LSOConfig = {
    rabbitmq: {
      url: getEnvVar("RABBITMQ_URL", "amqp://user:password@localhost:5672"),
      exchange: getEnvVar("RABBITMQ_LSO_EXCHANGE", "lso-events-exchange"),
      routingKey: getEnvVar("RABBITMQ_LSO_ROUTING_KEY", "event.created"),
    },
    security: {
      signatureSecret: getEnvVar("LSO_CORE_SIGNATURE_SECRET"),
    },
    publishing: {
      intervalMs: getEnvVarAsNumber("PUBLISH_INTERVAL_MS", 60000),
    },
    environment: getEnvVar("NODE_ENV", "development"),
  };

  validateConfig(config);

  return config;
}

function validateConfig(config: LSOConfig): void {
  if (
    !config.rabbitmq.url.startsWith("amqp://") &&
    !config.rabbitmq.url.startsWith("amqps://")
  ) {
    throw new Error("RABBITMQ_URL must start with amqp:// or amqps://");
  }

  if (config.rabbitmq.exchange.trim().length === 0) {
    throw new Error("RABBITMQ_LSO_EXCHANGE cannot be empty");
  }

  if (config.rabbitmq.routingKey.trim().length === 0) {
    throw new Error("RABBITMQ_LSO_ROUTING_KEY cannot be empty");
  }

  if (config.publishing.intervalMs < 1000) {
    throw new Error("PUBLISH_INTERVAL_MS must be at least 1000ms (1 second)");
  }

  if (config.publishing.intervalMs > 3600000) {
    throw new Error("PUBLISH_INTERVAL_MS cannot exceed 3600000ms (1 hour)");
  }
}

export const config = loadConfig();
