import { Router } from "express";
import { BetsController } from "../controllers/bets.controller";
import { MySQLBetRepository } from "../../infrastructure/repositories/bet.repository.mysql";
import { MySQLBalanceRepository } from "../../infrastructure/repositories/balance.repository.mysql";
import { MySQLEventRepository } from "../../infrastructure/repositories/event.repository.mysql";
import { PlaceBetService } from "../../application/services/place-bet.service";
import { BetEventsPublisher } from "../../infrastructure/messaging/bet-events-publisher";

const router = Router();


const betRepository = new MySQLBetRepository();
const balanceRepository = new MySQLBalanceRepository();
const eventRepository = new MySQLEventRepository();
const betEventsPublisher = new BetEventsPublisher();
const placeBetService = new PlaceBetService(
  balanceRepository,
  eventRepository,
  betEventsPublisher
);
const betsController = new BetsController(betRepository, placeBetService);


router.post("/", betsController.placeBet);


router.get("/user/:userId", betsController.getUserBets);


router.get("/:id", betsController.getBetById);

export default router;
