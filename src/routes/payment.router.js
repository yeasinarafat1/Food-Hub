import express from "express";
import { validateQuery } from "../middlewares/index.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import {
  getPaymentSummary,
  listMyPayments,
  listPaymentRecords,
  listTransactions,
} from "../controllers/payment.controller.js";
import {
  listMyPaymentsQuerySchema,
  listPaymentRecordsQuerySchema,
  listTransactionsQuerySchema,
  paymentSummaryQuerySchema,
} from "../validationSchema/payment.schema.js";

const router = express.Router();

router.get(
  "/mine",
  authenticate,
  validateQuery(listMyPaymentsQuerySchema),
  listMyPayments,
);

router.get(
  "/summary",
  authenticate,
  authorize("manager", "admin"),
  validateQuery(paymentSummaryQuerySchema),
  getPaymentSummary,
);
router.get(
  "/transactions",
  authenticate,
  authorize("manager", "admin"),
  validateQuery(listTransactionsQuerySchema),
  listTransactions,
);
router.get(
  "/records",
  authenticate,
  authorize("manager", "admin"),
  validateQuery(listPaymentRecordsQuerySchema),
  listPaymentRecords,
);

export default router;
