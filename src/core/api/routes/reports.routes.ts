import { Router } from "express";
import { ReportsController } from "../controllers/reports.controller";
import { GenerateWeeklyReportUseCase } from "../../application/use-cases/generate-weekly-report.use-case";
import { ReportPublisher } from "../../infrastructure/messaging/report-publisher";
import { MySQLBetRepository } from "../../infrastructure/repositories/bet.repository.mysql";
import { MySQLEventResultRepository } from "../../infrastructure/repositories/event-result.repository.mysql";

const router = Router();


const betRepository = new MySQLBetRepository();
const eventResultRepository = new MySQLEventResultRepository();


const reportPublisher = new ReportPublisher();


const generateWeeklyReportUseCase = new GenerateWeeklyReportUseCase(
  eventResultRepository,
  betRepository,
  reportPublisher
);


const reportsController = new ReportsController(generateWeeklyReportUseCase);


router.post("/weekly", (req, res) =>
  reportsController.generateWeeklyReport(req, res)
);

export default router;
