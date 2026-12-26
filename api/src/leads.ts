import { z } from "zod";

export const leadInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(320).transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(200).optional(),
  service: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10).max(4000),
  consent: z.literal(true),
  source: z.enum(["DIRECT", "SERVICE_PAGE", "GUIDED_FORM"]).default("DIRECT"),
}).strict();

export const leadStatusSchema = z.object({
  status: z.enum(["NEW", "CONTACTED", "CONVERTED", "CLOSED"]),
}).strict();
