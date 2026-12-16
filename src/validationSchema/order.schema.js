import { z } from "zod";
import { EXTRA_VALUES, PORTION_VALUES } from "../common/orderPricing.js";

const ORDER_STATUS_VALUES = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
];

const ORDER_TYPE_VALUES = ["dine-in", "delivery"];
const PAYMENT_METHOD_VALUES = ["card", "online", "cash"];
const PAYMENT_STATUS_VALUES = ["pending", "paid", "refunded"];

const objectIdString = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid id");

const isoDateField = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date")
  .transform((value) => new Date(value));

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

const cardSchema = z.object({
  cardholderName: z.string().trim().min(2).max(80),
  cardNumber: z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, ""))
    .refine((value) => /^\d{13,19}$/.test(value), "Enter a valid card number"),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY expiry format"),
  cvc: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, "Enter a 3 or 4 digit CVC"),
});

const paymentSchema = z
  .object({
    method: z.enum(PAYMENT_METHOD_VALUES).default("cash"),
    card: cardSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.method === "card" && !value.card) {
      ctx.addIssue({
        code: "custom",
        path: ["card"],
        message: "Card details are required for card payments",
      });
    }
  });

export const quoteOrderSchema = z.object({
  type: z.enum(ORDER_TYPE_VALUES),
  items: z.array(orderItemSchema).min(1).max(50),
});

export const createOrderSchema = z
  .object({
    type: z.enum(ORDER_TYPE_VALUES),
    items: z.array(orderItemSchema).min(1).max(50),
    customerName: z.string().trim().min(2).max(100),
    customerPhone: z.string().trim().min(3).max(30),
    customerEmail: z.string().trim().email().max(120).optional().or(z.literal("")),
    notes: z.string().trim().max(300).optional().default(""),
    reservationId: objectIdString.optional(),
    deliveryAddress: deliveryAddressSchema.optional(),
    payment: paymentSchema.optional().default({ method: "cash" }),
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

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(ORDER_STATUS_VALUES).optional(),
  uncompleted: z.enum(["true", "false"]).optional(),
  type: z.enum(ORDER_TYPE_VALUES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUS_VALUES).optional(),
  search: z.string().trim().max(100).optional().default(""),
  from: isoDateField.optional(),
  to: isoDateField.optional(),
});

export const DASHBOARD_RANGES = ["today", "7d", "30d"];

export const orderStatsQuerySchema = z.object({
  range: z.enum(DASHBOARD_RANGES).default("7d"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUS_VALUES),
});

export const updatePaymentStatusSchema = z.object({
  status: z.literal("paid"),
});
