import { Router, Request, Response, NextFunction } from "express";
import { query, body, validationResult } from "express-validator";
import { AuthService } from "../../application/services/auth.service";
import { OAuthService } from "../../application/services/oauth.service";
import { UserRepositoryMySQL } from "../../infrastructure/repositories/user.repository.mysql";
import { OAuthRepositoryMySQL } from "../../infrastructure/repositories/oauth.repository.mysql";
import { AppError } from "../middlewares/error.middleware";
import { authenticateToken } from "../middlewares/auth.middleware";

export const createOAuthRoutes = (): Router => {
  const router = Router();
  const userRepo = new UserRepositoryMySQL();
  const oauthRepo = new OAuthRepositoryMySQL();
  const authService = new AuthService(userRepo, oauthRepo);
  const oauthService = new OAuthService(userRepo, oauthRepo);

  
  router.post(
    "/token",
    [
      body("grant_type")
        .isIn(["authorization_code", "refresh_token"])
        .withMessage("Invalid grant_type"),
      body("client_id").notEmpty().withMessage("client_id is required"),
      body("client_secret").notEmpty().withMessage("client_secret is required"),
    ],
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
          throw new AppError(400, errors.array()[0].msg);
        }

        const {
          grant_type,
          client_id,
          client_secret,
          code,
          redirect_uri,
          refresh_token,
        } = req.body;

        
        if (!oauthService.validateClientId(client_id)) {
          throw new AppError(401, "Invalid client_id");
        }

        if (!oauthService.validateClientSecret(client_id, client_secret)) {
          throw new AppError(401, "Invalid client_secret");
        }

        if (grant_type === "authorization_code") {
          
          if (!code || !redirect_uri) {
            throw new AppError(
              400,
              "code and redirect_uri are required for authorization_code grant"
            );
          }

          const userId = await oauthService.validateAuthorizationCode(
            code,
            client_id,
            redirect_uri
          );
          const user = await userRepo.findById(userId);

          if (!user) {
            throw new AppError(404, "User not found");
          }

          const tokens = await authService.generateTokenPair(user, client_id);

          res.json(tokens);
        } else if (grant_type === "refresh_token") {
          
          if (!refresh_token) {
            throw new AppError(
              400,
              "refresh_token is required for refresh_token grant"
            );
          }

          const tokens = await authService.refreshAccessToken(
            refresh_token,
            client_id
          );

          res.json(tokens);
        }
      } catch (error: any) {
        next(new AppError(400, error.message));
      }
    }
  );

  
  router.get(
    "/userinfo",
    authenticateToken(authService),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const user = (req as any).user;

        const profile = await userRepo.getUserProfile(user.sub);

        if (!profile) {
          throw new AppError(404, "User not found");
        }

        res.json({
          sub: profile.id.toString(),
          email: profile.email,
          name: profile.fullName,
          email_verified: true,
        });
      } catch (error: any) {
        next(error);
      }
    }
  );

  return router;
};
