import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";


export interface IdPTokenPayload {
  sub: string; 
  email: string;
  name: string;
  iat: number;
  exp: number;
}

export interface AuthPayload {
  userId: number; 
  email: string;
  name: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}


export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    
    const gatewayUserId = req.headers["x-user-id"] as string;
    const gatewayUserEmail = req.headers["x-user-email"] as string;
    const gatewayUserName = req.headers["x-user-name"] as string;

    if (gatewayUserId) {
      
      req.user = {
        userId: parseInt(gatewayUserId),
        email: gatewayUserEmail || "",
        name: gatewayUserName || "",
      };
      next();
      return;
    }

    
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({ error: "No token provided" });
      return;
    }

    const token = authHeader.substring(7);

    
    const idpJwtSecret =
      process.env.IDP_JWT_SECRET ||
      process.env.JWT_SECRET ||
      "idp-jwt-secret-change-in-production";

    const payload = jwt.verify(token, idpJwtSecret) as IdPTokenPayload;

    
    req.user = {
      userId: parseInt(payload.sub), 
      email: payload.email,
      name: payload.name,
    };

    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid or expired token" });
  }
};


