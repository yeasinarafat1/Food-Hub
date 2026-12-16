import { z } from "zod";

const booleanish = z.preprocess((value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "on" || normalized === "1") return true;
    if (normalized === "false" || normalized === "off" || normalized === "0" || normalized === "") {
      return false;
    }
  }
  return value;
}, z.boolean());

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid category id");

const priceField = z.coerce.number().int().min(0);
const toDiscountValue = (value) => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed === "" ? null : Number(trimmed);
  }
  return value;
};
const discountField = z.preprocess(
  toDiscountValue,
  z.union([z.null(), z.number().int().min(0)]),
);

export const createFoodItemSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(500).optional().default(""),
    category: objectIdString,
    price: priceField,
    discountPrice: discountField.optional().default(null),
    available: booleanish.optional().default(true),
    featured: booleanish.optional().default(false),
  })
  .refine((data) => data.discountPrice === null || data.discountPrice < data.price, {
    message: "Discount price must be less than the price",
    path: ["discountPrice"],
  });

export const updateFoodItemSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    category: objectIdString.optional(),
    price: priceField.optional(),
    discountPrice: discountField.optional(),
    available: booleanish.optional(),
    featured: booleanish.optional(),
    removeImage: booleanish.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  })
  .refine(
    (data) =>
      data.discountPrice === undefined ||
      data.discountPrice === null ||
      data.price === undefined ||
      data.discountPrice < data.price,
    { message: "Discount price must be less than the price", path: ["discountPrice"] },
  );

export const listFoodItemsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  category: objectIdString.optional(),
  search: z.string().trim().max(100).optional().default(""),
  featured: z.enum(["true", "false"]).optional(),
  available: z.enum(["true", "false"]).optional(),
  sort: z.enum(["featured", "price-asc", "price-desc"]).default("featured"),
});
