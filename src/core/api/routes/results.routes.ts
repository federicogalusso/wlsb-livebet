import { Router } from "express";
import { ResultsController } from "../controllers/results.controller";
import { SubmitEventResultUseCase } from "../../application/use-cases/submit-event-result.use-case";
import { GenerateProfitabilityReportUseCase } from "../../application/use-cases/generate-profitability-report.use-case";
import { BetCalculationService } from "../../application/services/bet-calculation.service";
import { ReportPublisher } from "../../infrastructure/messaging/report-publisher";
import { MySQLBetRepository } from "../../infrastructure/repositories/bet.repository.mysql";
import { MySQLEventResultRepository } from "../../infrastructure/repositories/event-result.repository.mysql";
import { MySQLEventRepository } from "../../infrastructure/repositories/event.repository.mysql";
import { MySQLUserRepository } from "../../infrastructure/repositories/user.repository.mysql";
import { MySQLBalanceRepository } from "../../infrastructure/repositories/balance.repository.mysql";
import {
  authenticateCoreUser,
  requireRole,
} from "../middlewares/auth.middleware";

const router = Router();


const betRepository = new MySQLBetRepository();
const eventResultRepository = new MySQLEventResultRepository();
const userRepository = new MySQLUserRepository();
const balanceRepository = new MySQLBalanceRepository();
const betCalculationService = new BetCalculationService();
const eventRepository = new MySQLEventRepository();


const reportPublisher = new ReportPublisher();
const generateReportUseCase = new GenerateProfitabilityReportUseCase(
  reportPublisher
);

const submitEventResultUseCase = new SubmitEventResultUseCase(
  betRepository,
  eventResultRepository,
  userRepository,
  balanceRepository,
  betCalculationService,
  eventRepository,
  generateReportUseCase 
);

const resultsController = new ResultsController(submitEventResultUseCase);



router.post(
  "/:eventId/result",
  authenticateCoreUser,
  requireRole("fiscal"),
  resultsController.submitResult
);

export default router;
