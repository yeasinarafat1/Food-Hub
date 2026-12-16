import { z } from "zod";

const MAX_PASSWORD_BYTES = 72;

const withinByteLimit = (password) => Buffer.byteLength(password, "utf8") <= MAX_PASSWORD_BYTES;
const tooLongMessage = { message: "Password must be at most 72 bytes" };

const newPasswordSchema = z.string().min(8).refine(withinByteLimit, tooLongMessage);
const loginPasswordSchema = z.string().min(1).refine(withinByteLimit, tooLongMessage);

const phoneSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().replace(/[\s().-]/g, "") : value),
  z.string().regex(/^\+?[0-9]{7,15}$/, "Enter a valid phone number"),
);

export const registerSchema = z.object({
  first_name: z.string().trim().min(3).max(50),
  last_name: z.string().trim().min(3).max(50),
  email: z.email().trim().toLowerCase(),
  phone_number: phoneSchema,
  password: newPasswordSchema,
});

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: loginPasswordSchema,
  remember: z.boolean().optional().default(false),
});
