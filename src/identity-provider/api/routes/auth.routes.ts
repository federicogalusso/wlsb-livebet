import { Router, Request, Response, NextFunction } from "express";
import { body, validationResult } from "express-validator";
import { AuthService } from "../../application/services/auth.service";
import { OAuthService } from "../../application/services/oauth.service";
import { UserRepositoryMySQL } from "../../infrastructure/repositories/user.repository.mysql";
import { OAuthRepositoryMySQL } from "../../infrastructure/repositories/oauth.repository.mysql";
import { AppError } from "../middlewares/error.middleware";

export const createAuthRoutes = (): Router => {
  const router = Router();
  const userRepo = new UserRepositoryMySQL();
  const oauthRepo = new OAuthRepositoryMySQL();
  const authService = new AuthService(userRepo, oauthRepo);
  const oauthService = new OAuthService(userRepo, oauthRepo);

  
  router.post(
    "/register",
    [
      body("email").isEmail().withMessage("Invalid email"),
      body("password")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters"),
      body("fullName").optional().isString(),
    ],
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, errors.array()[0].msg);
        }

        const user = await authService.register(req.body);

        res.status(201).json({
          message: "User registered successfully",
          user: {
            id: user.id,
            email: user.email,
            fullName: user.fullName,
          },
        });
      } catch (error: any) {
        next(new AppError(400, error.message));
      }
    }
  );

  
  router.post(
    "/login",
    [
      body("email").isEmail().withMessage("Invalid email"),
      body("password").notEmpty().withMessage("Password is required"),
      body("client_id").notEmpty().withMessage("client_id is required"),
      body("client_secret").notEmpty().withMessage("client_secret is required"),
      body("scope").optional().isString(),
    ],
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, errors.array()[0].msg);
        }

        const { email, password, client_id, client_secret, scope } = req.body;

        
        if (!oauthService.validateClientId(client_id)) {
          throw new AppError(401, "Invalid client_id");
        }
        if (!oauthService.validateClientSecret(client_id, client_secret)) {
          throw new AppError(401, "Invalid client_secret");
        }

        
        const user = await authService.login({ email, password });

        
        const tokens = await authService.generateTokenPair(user, client_id);

        res.json(tokens);
      } catch (error: any) {
        next(new AppError(401, error.message));
      }
    }
  );

  return router;
};
