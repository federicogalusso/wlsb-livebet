import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { env } from "../config/env";
import { logger } from "../config/logger";
import {
  authenticateToken,
  optionalAuth,
} from "../middlewares/auth.middleware";
import { authRateLimiter } from "../middlewares/rate-limit.middleware";

const router = Router();




const createWebProxy = (
  pathRewrite: any = { "^/api/web": "/api" },
  additionalOptions = {}
) =>
  createProxyMiddleware({
    target: env.webServiceUrl,
    changeOrigin: true,
    pathRewrite,
    onProxyReq: (proxyReq, req, res) => {
      logger.info("Proxying to Web", {
        method: req.method,
        path: req.path,
        originalUrl: req.originalUrl,
        target: env.webServiceUrl,
      });

      proxyReq.setHeader("x-service-token", env.proxyServiceToken);

      
      if (
        (req.body ||
          req.method === "POST" ||
          req.method === "PUT" ||
          req.method === "PATCH") &&
        req.body
      ) {
        const bodyData = JSON.stringify(req.body);
        proxyReq.setHeader("Content-Type", "application/json");
        proxyReq.setHeader("Content-Length", Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }
    },
    onError: (err, req, res) => {
      logger.error("Web proxy error", { error: err.message, path: req.path });
      if (!res.headersSent) {
        (res as any).status(502).json({
          error: "Bad Gateway - Web service unavailable",
        });
      }
    },
    ...additionalOptions,
  });


router.use("/health", createWebProxy({ "^/api/web/health": "/health" }));


router.get(
  /\.(html|css|js|png|jpg|jpeg|gif|svg|ico)$/,
  createWebProxy({ "^/api/web": "" })
);


router.use("/auth/oauth", createWebProxy());
router.use("/auth/refresh", createWebProxy());


router.use("/events", optionalAuth, createWebProxy());


router.use("/deposits", authenticateToken, createWebProxy());
router.use("/auth/profile", authenticateToken, createWebProxy()); 
router.use("/payments", authenticateToken, createWebProxy());
router.use("/bets", authenticateToken, createWebProxy());
router.use("/balance", authenticateToken, createWebProxy());

export default router;
