import { Router } from "express";
import { DepositController } from "../controllers/deposit.controller";
import { authenticate } from "../middlewares/auth.middleware";


export function createDepositRouter(
  depositController: DepositController
): Router {
  const router = Router();

  
  router.post("/", authenticate, (req, res) =>
    depositController.createDeposit(req, res)
  );

  return router;
}
