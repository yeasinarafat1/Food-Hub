import { z } from "zod";
import { DATE_RANGES } from "../common/dateRange.js";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "../models/Order.js";

const emptyToUndefined = (value) => (value === "" ? undefined : value);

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
