import { z } from "zod";
import { DATE_RANGES, endOfToday } from "../common/dateRange.js";
import { EXPENSE_CATEGORIES } from "../models/Expense.js";

export const MAX_EXPENSE_AMOUNT = 100_000_000;

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const emptyToUndefined = (value) => (value === "" ? undefined : value);

function parseExpenseDate(value) {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(year, month - 1, day, 12, 0, 0, 0);
    if (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    ) {
      return parsed;
    }
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const expenseDateSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const parsed = parseExpenseDate(value);
    if (!parsed) {
      ctx.addIssue({ code: "custom", message: "Invalid expense date" });
      return z.NEVER;
    }
    if (parsed > endOfToday()) {
      ctx.addIssue({ code: "custom", message: "Expense date cannot be in the future" });
      return z.NEVER;
    }
    return parsed;
  });

const expenseAmountSchema = z
  .number({ message: "Amount must be an integer in poisha" })
  .int("Amount must be an integer in poisha")
  .min(1, "Amount must be greater than zero")
  .max(MAX_EXPENSE_AMOUNT, `Amount cannot exceed ${MAX_EXPENSE_AMOUNT} poisha`);

export const listExpensesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  range: z.enum(DATE_RANGES).default("30d"),
  category: z.preprocess(emptyToUndefined, z.enum(EXPENSE_CATEGORIES).optional()),
  search: z.string().trim().max(100).optional().default(""),
});

export const createExpenseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(100, "Title must be at most 100 characters"),
  category: z.enum(EXPENSE_CATEGORIES).default("ingredients"),
  amount: expenseAmountSchema,
  date: expenseDateSchema.optional(),
  note: z.string().trim().max(300, "Note must be at most 300 characters").optional().default(""),
});

export const updateExpenseSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, "Title must be at least 2 characters")
      .max(100, "Title must be at most 100 characters")
      .optional(),
    category: z.enum(EXPENSE_CATEGORIES).optional(),
    amount: expenseAmountSchema.optional(),
    date: expenseDateSchema.optional(),
    note: z.string().trim().max(300, "Note must be at most 300 characters").optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });
