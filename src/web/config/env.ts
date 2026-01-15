import * as dotenv from "dotenv";

dotenv.config();

export const config = {
  port: process.env.PORT || 3001,
  nodeEnv: process.env.NODE_ENV || "development",

  jwt: {
    secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
    refreshSecret:
      process.env.JWT_REFRESH_SECRET ||
      "your-refresh-secret-change-in-production",
    accessTokenExpiry: "15m",
    refreshTokenExpiry: "12h",
  },

  mysql: {
    host: process.env.MYSQL_HOST || "localhost",
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "secret",
    database: process.env.MYSQL_DATABASE || "wlsb_core",
  },

  redis: {
    url: process.env.REDIS_URL || "redis://localhost:6379",
  },

  rabbitmq: {
    url: process.env.RABBITMQ_URL || "amqp://localhost:5672",
    betCommandsExchange:
      process.env.RABBITMQ_BET_EXCHANGE || "wlsb.bet.commands",
    betCommandsRoutingKey:
      process.env.RABBITMQ_BET_ROUTING_KEY || "bet.place",
    betCommandsQueue:
      process.env.RABBITMQ_BET_QUEUE || "core.bet-commands",
  },

  core: {
    apiUrl: process.env.CORE_API_URL || "http://localhost:3000",
  },

  
  idp: {
    baseUrl: process.env.IDP_BASE_URL || "http://identity-provider:3001",
    internalUrl:
      process.env.IDP_INTERNAL_URL || "http://identity-provider:3001",
    jwtSecret:
      process.env.IDP_JWT_SECRET || "idp-jwt-secret-change-in-production",
  },

  
  payment: {
    apiUrl:
      process.env.PAYMENT_GATEWAY_URL || "https://api.payment-provider.com",
    apiKey: process.env.PAYMENT_API_KEY || "test-key",
  },

  
  oauth: {
    localIdp: {
      clientId: process.env.OAUTH_CLIENT_ID || "web-app",
      clientSecret: process.env.OAUTH_CLIENT_SECRET || "web-secret",
      redirectUri:
        process.env.OAUTH_REDIRECT_URI ||
        "http://localhost:8080/api/web/auth/oauth/callback",
    },
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      redirectUri:
        process.env.GOOGLE_REDIRECT_URI ||
        "http://localhost:3001/api/auth/oauth/google/callback",
    },
  },

  
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || "",
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY || "",
  },

  security: {
    serviceToken:
      process.env.SERVICE_TOKEN || "change-this-service-token-web-core",
    proxyServiceToken:
      process.env.PROXY_SERVICE_TOKEN || process.env.SERVICE_TOKEN || "change-this-service-token-web-core",
    messageSecret:
      process.env.RABBITMQ_MESSAGE_SECRET || process.env.SERVICE_TOKEN || "change-this-message-secret",
  },
};
