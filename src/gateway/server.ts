import app from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";

const startServer = () => {
  try {
    app.listen(env.port, "0.0.0.0", () => {
      logger.info("🚀 API Gateway started", {
        port: env.port,
        environment: env.nodeEnv,
        idpService: env.idpServiceUrl,
        webService: env.webServiceUrl,
        coreService: env.coreServiceUrl,
      });

      logger.info("📋 Route configuration", {
        identityProvider: "/api/idp/* (OAuth 2.0, authentication)",
        publicEndpoints: "/api/web/* (auth, payments, events, bets, balance)",
        internalEndpoints: "/api/core/* (criteria, results, reports)",
        healthCheck: "/health",
      });

      logger.info("✅ Gateway is ready to accept requests");
    });

    
    process.on("SIGTERM", () => {
      logger.info("SIGTERM received, shutting down gracefully");
      process.exit(0);
    });

    process.on("SIGINT", () => {
      logger.info("SIGINT received, shutting down gracefully");
      process.exit(0);
    });
  } catch (error) {
    logger.error("Failed to start gateway", { error });
    process.exit(1);
  }
};

startServer();
