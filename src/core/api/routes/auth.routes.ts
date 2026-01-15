import { Router } from "express";
import { CoreAuthController } from "../controllers/auth.controller";
import { LoginCoreUserUseCase } from "../../application/use-cases/login-core-user.use-case";
import { RefreshCoreTokenUseCase } from "../../application/use-cases/refresh-core-token.use-case";
import { MySQLUserRepository } from "../../infrastructure/repositories/user.repository.mysql";
import { TokenCacheService } from "../../infrastructure/cache/token-cache.service";
import { getRedisClient } from "../../infrastructure/cache/redis.connection";
import { authenticateCoreUser } from "../middlewares/auth.middleware";

const router = Router();




const userRepository = new MySQLUserRepository();
const redisClient = getRedisClient();


const JWT_SECRET = process.env.JWT_SECRET || "core-secret-change-in-production";
const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "core-refresh-secret-change-in-production";
const ACCESS_TOKEN_EXPIRY = process.env.JWT_ACCESS_TOKEN_EXPIRY || "15m";
const REFRESH_TOKEN_EXPIRY = process.env.JWT_REFRESH_TOKEN_EXPIRY || "12h";


const parseDurationToSeconds = (value: string, fallback: number): number => {
  const match = value.trim().match(/^(\d+)([smhd])$/i);
  if (!match) return fallback;

  const amount = Number(match[1]);
  const unit = match[2]?.toLowerCase();

  switch (unit) {
    case "s":
      return amount;
    case "m":
      return amount * 60;
    case "h":
      return amount * 60 * 60;
    case "d":
      return amount * 24 * 60 * 60;
    default:
      return fallback;
  }
};

const refreshTokenTtlSeconds = parseDurationToSeconds(
  REFRESH_TOKEN_EXPIRY,
  12 * 60 * 60
);
const tokenCacheService = new TokenCacheService(
  redisClient,
  refreshTokenTtlSeconds
);


const loginUseCase = new LoginCoreUserUseCase(
  userRepository,
  tokenCacheService,
  JWT_SECRET,
  JWT_REFRESH_SECRET,
  ACCESS_TOKEN_EXPIRY,
  REFRESH_TOKEN_EXPIRY
);

const refreshTokenUseCase = new RefreshCoreTokenUseCase(
  userRepository,
  tokenCacheService,
  JWT_SECRET,
  JWT_REFRESH_SECRET,
  ACCESS_TOKEN_EXPIRY
);

const authController = new CoreAuthController(
  loginUseCase,
  refreshTokenUseCase
);


router.post("/login", authController.login);
router.post("/refresh", authController.refreshToken);


router.get("/profile", authenticateCoreUser, authController.getProfile);

export default router;
