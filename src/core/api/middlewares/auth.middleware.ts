import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config/env";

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


export const authenticateCoreUser = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; 

  if (!token) {
    res.status(401).json({
      success: false,
      error: "Access token required",
      message: "Core endpoints require internal authentication",
    });
    return;
  }

  try {
    
    const decoded = jwt.verify(
      token,
      config.jwt.secret || "core-secret-change-in-production"
    ) as CoreJwtPayload;

    
    if (!["admin", "fiscal"].includes(decoded.role)) {
      res.status(403).json({
        success: false,
        error: "Forbidden",
        message: "This endpoint requires internal staff credentials",
      });
      return;
    }

    req.coreUser = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(403).json({
        success: false,
        error: "Invalid token",
        message: "Token signature verification failed",
      });
    } else if (error instanceof jwt.TokenExpiredError) {
      res.status(403).json({
        success: false,
        error: "Token expired",
        message: "Please login again",
      });
    } else {
      res.status(403).json({
        success: false,
        error: "Token validation failed",
      });
    }
  }
};


export const requireRole = (
  ...allowedRoles: Array<"admin" | "fiscal">
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.coreUser) {
      res.status(401).json({
        success: false,
        error: "Unauthorized",
        message: "Authentication required",
      });
      return;
    }

    if (!allowedRoles.includes(req.coreUser.role)) {
      res.status(403).json({
        success: false,
        error: "Forbidden",
        message: `Insufficient permissions. Required role: ${allowedRoles.join(
          " or "
        )}`,
        requiredRoles: allowedRoles,
        userRole: req.coreUser.role,
      });
      return;
    }

    next();
  };
};

export const authenticateAndRequireRole = (
  ...allowedRoles: Array<"admin" | "fiscal">
) => {
  return [authenticateCoreUser, requireRole(...allowedRoles)];
};
