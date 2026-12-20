import { z } from "zod";
import { EXTRA_VALUES, PORTION_VALUES } from "../common/orderPricing.js";

const ORDER_TYPE_VALUES = ["dine-in", "delivery"];

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid id");

const orderItemSchema = z.object({
  menuItem: objectIdString,
  quantity: z.coerce.number().int().min(1).max(99),
  portion: z.enum(PORTION_VALUES).optional().default("standard"),
  extras: z
    .array(z.enum(EXTRA_VALUES))
    .max(2)
    .refine((values) => new Set(values).size === values.length, {
      message: "Extras cannot repeat",
    })
    .optional()
    .default([]),
});

const deliveryAddressSchema = z.object({
  street: z.string().trim().min(1, "Street is required").max(200),
  city: z.string().trim().min(1, "City is required").max(100),
  area: z.string().trim().max(100).optional().default(""),
  note: z.string().trim().max(200).optional().default(""),
});

export const initSslCommerzSchema = z
  .object({
    type: z.enum(ORDER_TYPE_VALUES),
    items: z.array(orderItemSchema).min(1).max(50),
    customerName: z.string().trim().min(2).max(100),
    customerPhone: z.string().trim().min(3).max(30),
    customerEmail: z.string().trim().email().max(120).optional().or(z.literal("")),
    notes: z.string().trim().max(300).optional().default(""),
    reservationId: objectIdString.optional(),
    deliveryAddress: deliveryAddressSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "delivery") {
      if (data.reservationId) {
        ctx.addIssue({
          code: "custom",
          path: ["reservationId"],
          message: "Delivery orders cannot reference a reservation",
        });
      }
      if (!data.deliveryAddress?.street || !data.deliveryAddress?.city) {
        ctx.addIssue({
          code: "custom",
          path: ["deliveryAddress"],
          message: "Delivery orders require street and city",
        });
      }
    }
    if (data.type === "dine-in" && !data.reservationId) {
      ctx.addIssue({
        code: "custom",
        path: ["reservationId"],
        message: "Dine-in orders require a reservation",
      });
    }
  });
