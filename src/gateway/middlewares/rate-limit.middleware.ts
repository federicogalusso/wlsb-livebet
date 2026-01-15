import rateLimit from "express-rate-limit";
import { env } from "../config/env";


export const generalRateLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs, 
  max: env.rateLimitMaxRequests, 
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many requests from this IP, please try again later",
  },
  skip: (req) => {
    
    return req.path === "/health";
  },
});


export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 5, 
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: "Too many login attempts, please try again after 15 minutes",
  },
});
