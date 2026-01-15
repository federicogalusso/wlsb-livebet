import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { logger } from "../config/logger";

interface JwtPayload {
  userId: string;
  email: string;
  role?: string;
}

type DecodedToken = jwt.JwtPayload & {
  userId?: string;
  sub?: string;
  email?: string;
  role?: string;
  fullName?: string;
  name?: string;
};

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

const applyDecodedUserToRequest = (
  req: Request,
  decoded: DecodedToken
): void => {
  const userId = decoded.userId || decoded.sub;
  const email = decoded.email;
  const role = decoded.role;
  const name = decoded.fullName || decoded.name;

  if (userId || email || role) {
    req.user = {
      userId: String(userId ?? ""),
      email: email ?? "",
      role,
    };
  }

  if (userId) {
    req.headers["x-user-id"] = String(userId);
  }
  if (email) {
    req.headers["x-user-email"] = email;
  }
  if (role) {
    req.headers["x-user-role"] = role;
  }
  if (name) {
    req.headers["x-user-name"] = name;
  }
};

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ error: "Access token required" });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as DecodedToken;

    applyDecodedUserToRequest(req, decoded);

    logger.debug("Token validated", {
      userId: decoded.userId || decoded.sub,
      email: decoded.email,
    });
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(403).json({ error: "Invalid token" });
    } else if (error instanceof jwt.TokenExpiredError) {
      res.status(403).json({ error: "Token expired" });
    } else {
      logger.error("Token validation error", { error });
      res.status(403).json({ error: "Token validation failed" });
    }
  }
};


export const optionalAuth = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    next();
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as DecodedToken;
    applyDecodedUserToRequest(req, decoded);
  } catch (error) {
    logger.debug("Optional auth: invalid token ignored");
  }

  next();
};
