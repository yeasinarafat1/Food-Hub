import express from "express";
import { validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  getPaymentSummary,
  listTransactions,
} from "../controllers/payment.controller.js";
import {
  listTransactionsQuerySchema,
  paymentSummaryQuerySchema,
} from "../validationSchema/payment.schema.js";

const router = express.Router();

router.use(authenticate, authorize("manager", "admin"));

router.get("/summary", validateQuery(paymentSummaryQuerySchema), getPaymentSummary);
router.get("/transactions", validateQuery(listTransactionsQuerySchema), listTransactions);

export default router;
