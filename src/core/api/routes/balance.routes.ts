import { Router } from "express";
import { BalanceController } from "../controllers/balance.controller";
import { MySQLBalanceRepository } from "../../infrastructure/repositories/balance.repository.mysql";

const router = Router();


const balanceRepository = new MySQLBalanceRepository();
const balanceController = new BalanceController(balanceRepository);


router.get("/:userId", balanceController.getBalance);


router.post("/:userId/add", balanceController.addBalance);


router.post("/:userId/deduct", balanceController.deductBalance);

export default router;
