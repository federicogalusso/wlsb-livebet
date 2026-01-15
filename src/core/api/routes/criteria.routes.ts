import { Router } from "express";
import { CriteriaController } from "../controllers/criteria.controller";
import { CriteriaService } from "../../application/services/criteria.service";
import { NumericComparisonStrategy } from "../../application/strategies/numeric-comparison.strategy";
import { StringInclusionStrategy } from "../../application/strategies/string-inclusion.strategy";
import { BooleanMatchStrategy } from "../../application/strategies/boolean-match.strategy";
import { LeagueFilterStrategy } from "../../application/strategies/league-filter.strategy";
import { OddsFilterStrategy } from "../../application/strategies/odds-filter.strategy";
import { MySQLEventCriterionRepository } from "../../infrastructure/repositories/event-criterion.repository.mysql";
import {
  authenticateCoreUser,
  requireRole,
} from "../middlewares/auth.middleware";

const router = Router();

const eventCriterionRepository = new MySQLEventCriterionRepository();
const strategies = [
  new NumericComparisonStrategy(),
  new StringInclusionStrategy(),
  new BooleanMatchStrategy(),
  new LeagueFilterStrategy(),
  new OddsFilterStrategy(),
];

const criteriaService = new CriteriaService(
  eventCriterionRepository,
  strategies
);
const criteriaController = new CriteriaController(criteriaService);


router.get(
  "/",
  authenticateCoreUser,
  requireRole("admin"),
  criteriaController.list
);
router.post(
  "/",
  authenticateCoreUser,
  requireRole("admin"),
  criteriaController.create
);
router.put(
  "/:id",
  authenticateCoreUser,
  requireRole("admin"),
  criteriaController.update
);
router.delete(
  "/:id",
  authenticateCoreUser,
  requireRole("admin"),
  criteriaController.delete
);
router.post(
  "/evaluate",
  authenticateCoreUser,
  requireRole("admin"),
  criteriaController.evaluate
);

export default router;
