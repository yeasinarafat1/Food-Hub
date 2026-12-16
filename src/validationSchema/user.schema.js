import { z } from "zod";
import { USER_ROLES } from "../models/User.js";

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional().default(""),
  role: z.enum(USER_ROLES).optional(),
  isActive: z.enum(["true", "false"]).optional(),
});

export const updateUserSchema = z
  .object({
    role: z.enum(USER_ROLES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: "Provide role or isActive",
  });
