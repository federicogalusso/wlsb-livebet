import * as dotenv from "dotenv";

dotenv.config();

export const env = {
  port: parseInt(process.env.PORT || "8080", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  
  webServiceUrl: process.env.WEB_SERVICE_URL || "http://localhost:3000",
  coreServiceUrl: process.env.CORE_SERVICE_URL || "http://localhost:3002",
  idpServiceUrl: process.env.IDP_SERVICE_URL || "http://localhost:3001",

  proxyServiceToken:
    process.env.PROXY_SERVICE_TOKEN || "change-this-proxy-service-token",

  
  jwtSecret:
    process.env.IDP_JWT_SECRET ||
    process.env.JWT_SECRET ||
    "idp-jwt-secret-change-in-production",
  coreJwtSecret:
    process.env.CORE_JWT_SECRET || "core-jwt-secret-change-in-production",

  
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "60000", 10),
  rateLimitMaxRequests: parseInt(
    process.env.RATE_LIMIT_MAX_REQUESTS || "100",
    10
  ),

  
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:4200",

  
  logLevel: process.env.LOG_LEVEL || "info",
};
