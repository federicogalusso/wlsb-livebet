import { Router, type Request } from "express";
import proxy from "express-http-proxy";
import { env } from "../config/env";
import { logger } from "../config/logger";
import {
  authenticateCoreToken,
  optionalCoreAuth,
} from "../middlewares/core-auth.middleware";

const router = Router();




const createCoreProxy = (pathRewrite: string = "/api") =>
  proxy(env.coreServiceUrl, {
    proxyReqPathResolver: (req: Request) => {
      const newPath = req.url.replace(/^\//, pathRewrite + "/");
      logger.info("Proxying to Core", {
        method: req.method,
        originalPath: req.url,
        newPath,
        target: env.coreServiceUrl,
      });
      return newPath;
    },
    proxyReqBodyDecorator: (bodyContent: unknown, srcReq: Request) => {
      logger.info("Proxy body", {
        body:
          typeof bodyContent === "string" || Buffer.isBuffer(bodyContent)
            ? bodyContent.toString()
            : bodyContent,
        path: srcReq.url,
      });
      return bodyContent;
    },
    proxyReqOptDecorator: (proxyReqOpts: any) => {
      proxyReqOpts.headers = {
        ...(proxyReqOpts.headers || {}),
        "x-service-token": env.proxyServiceToken,
      } as any;
      return proxyReqOpts;
    },
  });


router.use("/health", createCoreProxy("/health"));


router.use("/auth", optionalCoreAuth, createCoreProxy("/api/auth"));



router.use("/events", createCoreProxy("/api/events"));


router.use("/balance", createCoreProxy("/api/balance"));
router.use("/bets", createCoreProxy("/api/bets"));


router.use("/criteria", authenticateCoreToken, createCoreProxy("/api/criteria"));
router.use("/results", authenticateCoreToken, createCoreProxy("/api/results"));
router.use("/reports", authenticateCoreToken, createCoreProxy("/api/reports"));

export default router;
