import { z } from "zod";
import { DATE_RANGES } from "../common/dateRange.js";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "../models/Order.js";
import { PAYMENT_PROVIDERS, PAYMENT_RECORD_STATUSES } from "../models/Payment.js";

const emptyToUndefined = (value) => (value === "" ? undefined : value);
const RECORD_RANGES = [...DATE_RANGES, "all"];

export const paymentSummaryQuerySchema = z.object({
  range: z.enum(DATE_RANGES).default("30d"),
});

export const listTransactionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  range: z.enum(DATE_RANGES).default("30d"),
  method: z.preprocess(emptyToUndefined, z.enum(PAYMENT_METHODS).optional()),
  status: z.preprocess(emptyToUndefined, z.enum(PAYMENT_STATUSES).optional()),
  search: z.string().trim().max(100).optional().default(""),
});

export const listPaymentRecordsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  range: z.enum(RECORD_RANGES).default("all"),
  provider: z.preprocess(emptyToUndefined, z.enum(PAYMENT_PROVIDERS).optional()),
  status: z.preprocess(emptyToUndefined, z.enum(PAYMENT_RECORD_STATUSES).optional()),
  search: z.string().trim().max(100).optional().default(""),
});

export const listMyPaymentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
