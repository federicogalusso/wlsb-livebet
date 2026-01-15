import { Request, Response, NextFunction } from "express";
import { config } from "../../config/env";

export const enforceServiceToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (req.path === "/health") {
    return next();
  }

  const token = (req.headers["x-service-token"] as string | undefined) || undefined;

  const validTokens = [config.security.serviceToken, config.security.proxyServiceToken].filter(
    Boolean
  );

  if (!token || !validTokens.includes(token)) {
    return res.status(401).json({
      success: false,
      error: "Unauthorized service access",
    });
  }

  return next();
};
