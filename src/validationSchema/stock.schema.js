import { z } from "zod";
import { STOCK_STATUSES } from "../models/Stock.js";

const MAX_STOCK_QUANTITY = 1_000_000;
const emptyToUndefined = (value) => (value === "" ? undefined : value);

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ingredient id");

const quantitySchema = z
  .number({ message: "Quantity must be a number" })
  .finite("Quantity must be a valid number")
  .min(0, "Quantity cannot be negative")
  .max(MAX_STOCK_QUANTITY, `Quantity cannot exceed ${MAX_STOCK_QUANTITY}`);

export const ADJUST_MODES = ["add", "deduct", "set"];

export const listStocksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z.preprocess(emptyToUndefined, z.enum(STOCK_STATUSES).optional()),
  search: z.string().trim().max(80).optional().default(""),
});

export const createStockSchema = z.object({
  ingredientId: objectIdString,
  quantity: quantitySchema,
  lowStockThreshold: quantitySchema,
});

export const updateStockSchema = z
  .object({
    quantity: quantitySchema.optional(),
    lowStockThreshold: quantitySchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const adjustStockSchema = z
  .object({
    mode: z.enum(ADJUST_MODES),
    quantity: quantitySchema,
  })
  .superRefine((data, ctx) => {
    if ((data.mode === "add" || data.mode === "deduct") && data.quantity <= 0) {
      ctx.addIssue({
        code: "custom",
        path: ["quantity"],
        message: "Adjustment quantity must be greater than zero",
      });
    }
  });
