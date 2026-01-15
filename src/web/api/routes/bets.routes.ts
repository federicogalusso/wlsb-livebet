import { Router } from "express";
import { BetsController } from "../controllers/bets.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { CoreHttpClient } from "../../infrastructure/http/core-client";
import { config } from "../../config/env";
import { BetCommandPublisher } from "../../infrastructure/messaging/bet-command.publisher";

const router = Router();


const coreClient = new CoreHttpClient(
  config.core.apiUrl || "http://localhost:3000"
);


const betCommandPublisher = new BetCommandPublisher();


const betsController = new BetsController(
  coreClient,
  betCommandPublisher
);


router.post("/", authenticate, betsController.placeBet);


router.get("/status/:id", authenticate, betsController.getBetStatus);


router.get("/", authenticate, betsController.getUserBets);

export default router;
