import express from "express";
import { corsOptions } from "./middlewares/cors.middleware";
import {
  securityHeaders,
  sanitizeInput,
} from "./middlewares/security.middleware";
import { generalRateLimiter } from "./middlewares/rate-limit.middleware";
import { logger } from "./config/logger";
import webProxy from "./routes/web-proxy";
import coreProxy from "./routes/core-proxy";
import idpProxy from "./routes/idp-proxy";

const app = express();




app.use(securityHeaders);
app.use(corsOptions);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(sanitizeInput);


app.use(generalRateLimiter);


app.use((req, res, next) => {
  logger.info("Incoming request", {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get("user-agent"),
  });
  next();
});


app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "gateway",
    timestamp: new Date().toISOString(),
  });
});



app.use("/api/idp", express.json(), idpProxy);


app.use("/api/web", express.json(), webProxy);


app.use("/api/core", express.json(), coreProxy);


app.use("*", (req, res) => {
  logger.warn("Route not found", { path: req.originalUrl, method: req.method });
  res.status(404).json({
    error: "Not Found",
    message: "The requested resource does not exist",
    path: req.originalUrl,
  });
});


app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    logger.error("Unhandled error", {
      error: err.message,
      stack: err.stack,
      path: req.path,
    });

    res.status(500).json({
      error: "Internal Server Error",
      message:
        process.env.NODE_ENV === "production"
          ? "An error occurred"
          : err.message,
    });
  }
);

export default app;
