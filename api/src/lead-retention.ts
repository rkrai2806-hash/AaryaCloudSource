import { prisma } from "./db.js";

export async function purgeExpiredLeads() {
  return prisma.$executeRaw`
    DELETE FROM "leads"
    WHERE "status" IN ('CLOSED'::"LeadStatus", 'CONVERTED'::"LeadStatus")
      AND "closed_at" + INTERVAL '12 months' <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC')
  `;
}
