import { z } from "zod";

export const TABLE_STATUS_VALUES = ["available", "occupied", "reserved"];

export const createTableSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .regex(/^[a-zA-Z0-9-]+$/, "Use letters, digits or dashes only")
    .transform((value) => value.toUpperCase()),
  seats: z.coerce.number().int().min(1).max(50),
});

export const updateTableStatusSchema = z.object({
  status: z.enum(TABLE_STATUS_VALUES),
});

export const listTablesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(100),
  status: z.enum(TABLE_STATUS_VALUES).optional(),
  isActive: z.enum(["true", "false"]).optional(),
});
