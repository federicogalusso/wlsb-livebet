import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { env } from "../config/env";
import { logger } from "../config/logger";

const router = Router();




const createIdpProxy = (additionalOptions = {}) =>
  createProxyMiddleware({
    target: env.idpServiceUrl,
    changeOrigin: true,
    pathRewrite: { "^/api/idp": "" },
    onProxyReq: (proxyReq, req, res) => {
      logger.info("Proxying to Identity Provider", {
        method: req.method,
        path: req.path,
        originalUrl: req.originalUrl,
        target: env.idpServiceUrl,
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
    onProxyRes: (proxyRes, req, res) => {
      
      logger.info("IDP proxy response", {
        statusCode: proxyRes.statusCode,
        path: req.path,
      });
    },
    onError: (err, req, res) => {
      logger.error("IDP proxy error", { error: err.message, path: req.path });
      if (!res.headersSent) {
        (res as any).status(502).json({
          error: "Bad Gateway - Identity Provider unavailable",
        });
      }
    },
    ...additionalOptions,
  });


router.use("/health", createIdpProxy());


router.use("/token", createIdpProxy());
router.use("/userinfo", createIdpProxy());



router.use("/auth", createIdpProxy({ pathRewrite: { "^/api/idp/auth": "/api/auth" } }));

export default router;
