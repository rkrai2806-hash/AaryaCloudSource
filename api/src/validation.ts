import { z } from "zod";

export const signupSchema = z.object({
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(128),
  name: z.string().trim().min(2).max(160),
  organization: z.string().trim().max(200).optional(),
  role: z.enum(["CLIENT", "ENGINEER"]).default("CLIENT"),
});

export const loginSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});
