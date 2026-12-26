import { z } from "zod";

const optionalText = (max: number) => z.string().trim().max(max).nullable();

export const contentInputSchema = z.object({
  kind: z.enum(["BLOG", "FAQ"]),
  slug: z.string().trim().min(1).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(3).max(200),
  body: z.string().trim().min(10).max(30000),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  publishedAt: z.string().datetime().nullable(),
  authorName: optionalText(160),
  authorBio: optionalText(1000),
  category: optionalText(100),
  tags: z.array(z.string().trim().min(1).max(60)).max(15),
  featuredImageUrl: z.string().url().max(1000).refine((value) => value.startsWith("https://")).nullable(),
  seoTitle: optionalText(200),
  seoDescription: optionalText(320),
  serviceSlug: z.enum(["infra", "security", "software", "ai", "network", "database", "erp", "managed", "procurement", "contactcenter", "cctv", "staffing"]).nullable(),
}).strict().refine((value) => value.status !== "PUBLISHED" || value.publishedAt !== null, {
  path: ["publishedAt"],
  message: "A publication date is required for published content.",
});

export const aiApprovalSchema = z.object({ approved: z.boolean(), version: z.number().int().positive() }).strict();
