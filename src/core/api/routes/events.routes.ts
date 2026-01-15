import { Router } from "express";
import { EventsController } from "../controllers/events.controller";
import {
  authenticateCoreUser,
  requireRole,
} from "../middlewares/auth.middleware";

const router = Router();
const eventsController = new EventsController();

const resetAuthMiddleware = (
  req: any,
  res: any,
  next: () => void
): void => {
  const sharedSecret = process.env.CORE_EVENTS_RESET_SECRET;
  const headerSecret =
    (req.headers["x-internal-reset-token"] as string) ||
    (req.headers["x-internal-reset-token".toLowerCase()] as string);

  if (sharedSecret && headerSecret === sharedSecret) {
    next();
    return;
  }

  authenticateCoreUser(req, res, () => {
    requireRole("admin")(req, res, next);
  });
};

router.get("/", eventsController.listEvents);

router.get("/live", eventsController.listLiveEvents);

router.get("/:id", eventsController.getEvent);

router.post("/reset", resetAuthMiddleware, eventsController.resetEvents);

export default router;
