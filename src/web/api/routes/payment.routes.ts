
import { Router } from "express";
import { PaymentController } from "../controllers/payment.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { AddFundsUseCase } from "../../application/use-cases/add-funds.use-case";
import { MySQLPaymentRepository } from "../../infrastructure/repositories/payment.repository.mysql";
import { PaymentGatewayService } from "../../infrastructure/payment/payment-gateway.service";
import { CoreHttpClient } from "../../infrastructure/http/core-client";
import { config } from "../../config/env";

const router = Router();

const paymentRepository = new MySQLPaymentRepository();
const paymentGateway = new PaymentGatewayService(
  config.payment.apiUrl,
  config.payment.apiKey
);
const coreClient = new CoreHttpClient(config.core.apiUrl);

const addFundsUseCase = new AddFundsUseCase(
  paymentRepository,
  paymentGateway,
  coreClient
);

const paymentController = new PaymentController(addFundsUseCase);


router.post("/add-funds", authenticate, paymentController.addFunds);

export default router;
