import { z } from "zod";

const nameField = z.string().trim().min(2).max(60);
const descriptionField = z.string().trim().max(200);
const iconField = z
  .string()
  .trim()
  .max(60)
  .regex(/^[a-z0-9_]+$/, "Use a Material Symbols icon name");
const isActiveField = z.boolean();
const sortOrderField = z.coerce.number().int().min(0).max(9999);

export const createCategorySchema = z.object({
  name: nameField,
  description: descriptionField.optional().default(""),
  icon: iconField.optional().default("restaurant_menu"),
  isActive: isActiveField.optional().default(true),
  sortOrder: sortOrderField.optional().default(0),
});

export const updateCategorySchema = z
  .object({
    name: nameField.optional(),
    description: descriptionField.optional(),
    icon: iconField.optional(),
    isActive: isActiveField.optional(),
    sortOrder: sortOrderField.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const listCategoriesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(100).optional().default(""),
  isActive: z.enum(["true", "false"]).optional(),
});
