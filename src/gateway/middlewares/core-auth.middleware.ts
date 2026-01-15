import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { logger } from "../config/logger";

interface CoreJwtPayload {
  userId: string;
  email: string;
  role: "admin" | "fiscal";
}

declare global {
  namespace Express {
    interface Request {
      coreUser?: CoreJwtPayload;
    }
  }
}


export const authenticateCoreToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; 

  if (!token) {
    res.status(401).json({
      error: "Access token required",
      message: "Core endpoints require internal staff authentication",
    });
    return;
  }

  try {
    
    const decoded = jwt.verify(token, env.coreJwtSecret) as CoreJwtPayload;

    
    if (!["admin", "fiscal"].includes(decoded.role)) {
      res.status(403).json({
        error: "Forbidden",
        message: "This endpoint requires internal staff credentials",
      });
      return;
    }

    req.coreUser = decoded;

    
    req.headers["x-user-id"] = decoded.userId;
    req.headers["x-user-email"] = decoded.email;
    req.headers["x-user-role"] = decoded.role;

    logger.debug("Core token validated", {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    });

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(403).json({ error: "Invalid token" });
    } else if (error instanceof jwt.TokenExpiredError) {
      res.status(403).json({ error: "Token expired" });
    } else {
      logger.error("Core token validation error", { error });
      res.status(403).json({ error: "Token validation failed" });
    }
  }
};


export const optionalCoreAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, env.coreJwtSecret) as CoreJwtPayload;
      if (["admin", "fiscal"].includes(decoded.role)) {
        req.coreUser = decoded;
        req.headers["x-user-id"] = decoded.userId;
        req.headers["x-user-email"] = decoded.email;
        req.headers["x-user-role"] = decoded.role;
      }
    } catch (error) {
      
      logger.debug("Optional core auth: invalid token ignored");
    }
  }

  next();
};
