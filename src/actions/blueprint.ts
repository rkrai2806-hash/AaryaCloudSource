"use server";

import { z } from "zod";
import {
  COMPLIANCE,
  DOMAINS,
  INDUSTRIES,
  SCOPES,
  type Domain,
} from "@/lib/portal-data";

const requestSchema = z.object({
  industry: z.enum(INDUSTRIES),
  domain: z.enum(DOMAINS),
  description: z.string().trim().min(10).max(4000),
});

export type Blueprint = {
  cost: number;
  weeks: number;
  scope: string[];
  compliance: string[];
  milestones: { name: string; percentage: number; amount: number }[];
};

const BASE_COST: Record<Domain, number> = {
  "Custom Software": 18_000,
  "Mobile App": 14_000,
  ERP: 32_000,
  "Data Center / Networking": 26_000,
  Hardware: 12_000,
  "Cybersecurity / VAPT Audit": 9_000,
};

export async function generateBlueprint(input: unknown): Promise<Blueprint> {
  const parsed = requestSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Please provide a valid industry, domain, and project description.");
  }

  const { industry, domain, description } = parsed.data;
  const size = Math.max(1, Math.round(description.split(/\s+/).length / 12));
  const cost =
    Math.round(
      (BASE_COST[domain] * (1 + Math.min(size, 8) * 0.08)) / 100,
    ) * 100;
  const milestones = [
    { name: "Initiation & Kick-off", percentage: 30 },
    { name: "Delivery & UAT", percentage: 40 },
    { name: "Security Sign-off", percentage: 30 },
  ].map((milestone) => ({
    ...milestone,
    amount: Math.round((cost * milestone.percentage) / 100),
  }));

  return {
    cost,
    weeks: 6 + Math.min(size, 10),
    scope: SCOPES[domain],
    compliance: COMPLIANCE[industry],
    milestones,
  };
}
