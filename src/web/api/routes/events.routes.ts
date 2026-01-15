import { Router } from "express";
import { EventsController } from "../controllers/events.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { ListEventsUseCase } from "../../application/use-cases/list-events.use-case";
import { CoreHttpClient } from "../../infrastructure/http/core-client";
import { config } from "../../config/env";

const router = Router();


const coreClient = new CoreHttpClient(
  config.core.apiUrl || "http://localhost:3000"
);


const listEventsUseCase = new ListEventsUseCase(coreClient);


const eventsController = new EventsController(listEventsUseCase);


router.get("/", authenticate, eventsController.listEvents);

export default router;
