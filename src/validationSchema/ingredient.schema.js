import { z } from "zod";

const emptyToUndefined = (value) => (value === "" ? undefined : value);

export const listIngredientsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(80).optional().default(""),
  isActive: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
  unstocked: z.preprocess(emptyToUndefined, z.enum(["true", "false"]).optional()),
});

export const createIngredientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ingredient name must be at least 2 characters")
    .max(80, "Ingredient name must be at most 80 characters"),
  unit: z
    .string()
    .trim()
    .min(1, "Unit is required")
    .max(20, "Unit must be at most 20 characters")
    .default("pcs"),
  isActive: z.boolean().optional().default(true),
});

export const updateIngredientSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Ingredient name must be at least 2 characters")
      .max(80, "Ingredient name must be at most 80 characters")
      .optional(),
    unit: z
      .string()
      .trim()
      .min(1, "Unit is required")
      .max(20, "Unit must be at most 20 characters")
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });
