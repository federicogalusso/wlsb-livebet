import express from "express";
import authRoutes from "./api/routes/auth.routes";
import criteriaRoutes from "./api/routes/criteria.routes";
import resultsRoutes from "./api/routes/results.routes";
import reportsRoutes from "./api/routes/reports.routes";
import eventsRoutes from "./api/routes/events.routes";
import balanceRoutes from "./api/routes/balance.routes";
import betsRoutes from "./api/routes/bets.routes";
import * as dotenv from "dotenv";
import { connectMySQL } from "./infrastructure/database/mysql.connection";
import { connectRabbitMQ } from "./infrastructure/messaging/rabbitmq.connection";
import { startBetCommandsConsumer } from "./infrastructure/messaging/bet-commands.consumer";
import { PlaceBetService } from "./application/services/place-bet.service";
import { MySQLBalanceRepository } from "./infrastructure/repositories/balance.repository.mysql";
import { MySQLEventRepository } from "./infrastructure/repositories/event.repository.mysql";
import { BetEventsPublisher } from "./infrastructure/messaging/bet-events-publisher";
import { enforceServiceToken } from "./api/middlewares/service-auth.middleware";

dotenv.config();

const app = express();

const betCommandsPlaceBetService = new PlaceBetService(
  new MySQLBalanceRepository(),
  new MySQLEventRepository(),
  new BetEventsPublisher()
);

app.use(express.json());


app.use(enforceServiceToken);


app.use("/api/auth", authRoutes);


app.use("/api/events", eventsRoutes);


app.use("/api/balance", balanceRoutes);
app.use("/api/bets", betsRoutes);


app.use("/api/criteria", criteriaRoutes);
app.use("/api/results", resultsRoutes);
app.use("/api/reports", reportsRoutes);


app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "core" });
});

const initializeConnections = async () => {
  try {
    await connectMySQL();
    await connectRabbitMQ();
    await startBetCommandsConsumer(betCommandsPlaceBetService);
    console.log(
      "✅ Core service: MySQL and RabbitMQ connected (bet commands listener ready)"
    );
  } catch (error) {
    console.error("❌ Failed to initialize connections:", error);
    process.exit(1);
  }
};

initializeConnections();

export default app;
