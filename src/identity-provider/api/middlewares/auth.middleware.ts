import { Request, Response, NextFunction } from "express";
import { AuthService } from "../../application/services/auth.service";
import { AppError } from "../middlewares/error.middleware";

export const authenticateToken = (authService: AuthService) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const authHeader = req.headers.authorization;

      if (!authHeader || !authHeader.startsWith("Bearer ")) {
        throw new AppError(401, "No token provided");
      }

      const token = authHeader.substring(7);

      const payload = await authService.verifyAccessToken(token);

      
      (req as any).user = payload;

      next();
    } catch (error) {
      next(new AppError(401, "Invalid or expired token"));
    }
  };
};
