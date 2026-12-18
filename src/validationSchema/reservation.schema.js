import { z } from "zod";

export const RESERVATION_STATUS_VALUES = [
  "confirmed",
  "seated",
  "completed",
  "cancelled",
  "no-show",
];

const isoDateField = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date and time")
  .transform((value) => new Date(value));

const guestsField = z.coerce.number().int().min(1).max(20);

export const createReservationSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(3).max(30),
  guests: guestsField,
  startsAt: isoDateField,
  notes: z.string().trim().max(300).optional().default(""),
  // Storefront self-booking for staff roles; admin-panel guest bookings omit it.
  forSelf: z.boolean().optional().default(false),
});

export const availabilityQuerySchema = z.object({
  startsAt: isoDateField,
  guests: guestsField,
});

export const listReservationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(RESERVATION_STATUS_VALUES).optional(),
  search: z.string().trim().max(100).optional().default(""),
  from: isoDateField.optional(),
  to: isoDateField.optional(),
  sort: z.enum(["asc", "desc"]).default("asc"),
});

export const updateReservationStatusSchema = z.object({
  status: z.enum(RESERVATION_STATUS_VALUES),
});
