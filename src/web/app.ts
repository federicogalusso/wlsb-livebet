import express from "express";
import path from "path";
import authRoutes from "./api/routes/auth.routes";
import paymentRoutes from "./api/routes/payment.routes";
import eventsRoutes from "./api/routes/events.routes";
import betsRoutes from "./api/routes/bets.routes";
import balanceRoutes from "./api/routes/balance.routes";
import { createDepositRouter } from "./api/routes/deposit.routes";
import { DepositController } from "./api/controllers/deposit.controller";
import { DepositUseCase } from "./application/use-cases/deposit-funds.use-case";
import { StripeService } from "./infrastructure/payment/stripe.service";
import { CoreHttpClient } from "./infrastructure/http/core-client";
import { config } from "./config/env";
import { enforceServiceToken } from "./api/middlewares/service-auth.middleware";
import * as dotenv from "dotenv";
import { connectMySQL } from "./infrastructure/database/mysql.connection";
import { connectRedis } from "./infrastructure/cache/redis.connection";

dotenv.config();

const app = express();

app.use(express.json());


app.use(express.static(path.join(__dirname, "public")));


app.use(enforceServiceToken);


app.use("/api/auth", authRoutes);
app.use("/api/payment", paymentRoutes);


if (config.stripe.secretKey && config.stripe.secretKey.startsWith("sk_")) {
  const stripeService = new StripeService(config.stripe.secretKey);
  const coreClient = new CoreHttpClient(config.core.apiUrl);
  const depositUseCase = new DepositUseCase(stripeService, coreClient);
  const depositController = new DepositController(depositUseCase);
  const depositRouter = createDepositRouter(depositController);
  app.use("/api/deposits", depositRouter);
  console.log("✅ Stripe integration enabled");
} else {
  console.log("⚠️  Stripe integration disabled (keys not configured)");
}


app.use("/api/events", eventsRoutes);
app.use("/api/bets", betsRoutes);
app.use("/api/balance", balanceRoutes);


app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "web" });
});

const initializeConnections = async () => {
  try {
    await connectMySQL();
    await connectRedis();
    console.log("✅ Web service: MySQL and Redis connected");
  } catch (error) {
    console.error("❌ Failed to initialize connections:", error);
    process.exit(1);
  }
};

initializeConnections();

export default app;
