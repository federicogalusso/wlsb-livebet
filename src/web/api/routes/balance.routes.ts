import { Router } from "express";
import { BalanceController } from "../controllers/balance.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { GetBalanceUseCase } from "../../application/use-cases/get-balance.use-case";
import { CoreHttpClient } from "../../infrastructure/http/core-client";
import { BalanceCacheService } from "../../infrastructure/cache/balance-cache.service";
import { getRedisClient } from "../../infrastructure/cache/redis.connection";
import { config } from "../../config/env";

const router = Router();


const coreClient = new CoreHttpClient(
  config.core.apiUrl || "http://localhost:3000"
);
const redisClient = getRedisClient();
const balanceCache = new BalanceCacheService(redisClient);


const getBalanceUseCase = new GetBalanceUseCase(coreClient, balanceCache);


const balanceController = new BalanceController(getBalanceUseCase);


router.get("/", authenticate, balanceController.getBalance);

export default router;
