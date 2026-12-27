import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import type { Role, TicketStatus } from "@prisma/client";
import pkg from "@prisma/client";
import type { Request } from "express";
import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { authRoutes, requireAuth, requireRole } from "./auth.js";
import { dashboardMonths } from "./admin-dashboard.js";
import { chatRequestSchema, requestChatReply } from "./chat.js";
import { leadInputSchema, leadStatusSchema } from "./leads.js";
import { openAiRequestSchema, requestOpenAiReply } from "./openai-assistant.js";
import { fetchPublishedServices, requestHomepageReply } from "./home-assistant.js";
import { aiApprovalSchema, contentInputSchema } from "./content.js";
import { asyncRoute, HttpError } from "./http.js";

const { Role: RoleEnum, TicketStatus: TicketStatusEnum } = pkg;

const uuid = z.string().uuid();
const ticketStatuses = ["OPEN", "MATCHING", "IN_PROGRESS", "COMPLETED", "CANCELLED"] as const;
const industries = [
  "Hospital / Healthcare",
  "Oil & Gas",
  "Manufacturing",
  "Hotels & Hospitality",
  "Schools & Education",
] as const;
const domains = [
  "Custom Software",
  "Mobile App",
  "ERP",
  "Data Center / Networking",
  "Hardware",
  "Cybersecurity / VAPT Audit",
] as const;
const NDA_DOCUMENT_VERSION = "v1";
const NDA_DOCUMENT_TEXT =
  "This Mutual NDA is entered between Aaryacloud Pvt Ltd (“Aaryacloud”) and the undersigned organisation (“Client”). Both parties agree to hold all technical, commercial and personal information shared in connection with the engagement in strict confidence, to use it solely for evaluating and delivering the services, and to restrict access to personnel with a need to know under equivalent obligations. Obligations survive for five (5) years after termination. Data is stored on ISO 27001 and SOC 2 Type II audited infrastructure and may be disclosed only where required by law. Governing law and jurisdiction follow the client's region as agreed in the Master Services Agreement.";

const ticketCreateSchema = z.object({
  title: z.string().trim().min(4).max(240),
  description: z.string().trim().min(10).max(4000),
  industry: z.enum(industries),
  domain: z.enum(domains),
  location: z.string().trim().min(2).max(160),
  budgetCents: z.number().int().positive().max(100_000_000_00),
  currency: z.string().length(3).default("USD"),
  estimateWeeks: z.number().int().min(1).max(260),
});

const engineerSchema = z.object({
  mastery: z.string().trim().min(2).max(80),
  experience: z.number().int().min(1).max(50),
  workMode: z.string().trim().min(2).max(80),
  ndaPledged: z.literal(true),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  organization: z.string().trim().max(200).nullable().optional(),
});

const ndaSchema = z.object({
  signerName: z.string().trim().min(2).max(160),
  organization: z.string().trim().min(2).max(200),
  accepted: z.literal(true),
});

function getPagination(request: Request) {
  const parsed = z
    .object({
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
    })
    .parse(request.query);
  return parsed;
}

function assertTicketAccess(
  ticket: { ownerId: string },
  userId: string,
  role: Role,
) {
  if (role !== RoleEnum.ADMIN && ticket.ownerId !== userId) {
    throw new HttpError(404, "Ticket not found.", "NOT_FOUND");
  }
}

export const router = Router();

let chatInProgress = false;
let openAiInProgress = false;

router.get("/health", (_request, response) => {
  response.json({ data: { status: "ok" } });
});

router.get("/assistant/status", (_request, response) => {
  response.set("Cache-Control", "no-store");
  response.json({ data: { enabled: config.ASSISTANT_PROVIDER === "ollama" || Boolean(config.OPENAI_API_KEY && config.OPENAI_MODEL), provider: config.ASSISTANT_PROVIDER } });
});

router.post(
  "/assistant",
  asyncRoute(async (request, response) => {
    const { messages, webSearchConsent } = openAiRequestSchema.parse(request.body);
    const local = config.ASSISTANT_PROVIDER === "ollama";
    if (local && webSearchConsent) throw new HttpError(400, "Web search is unavailable for the local assistant.", "WEB_SEARCH_UNAVAILABLE");
    if (!local && (!config.OPENAI_API_KEY || !config.OPENAI_MODEL)) {
      throw new HttpError(503, "The assistant is not configured. Please use the enquiry form.", "ASSISTANT_UNAVAILABLE");
    }
    if (local ? chatInProgress : openAiInProgress) {
      throw new HttpError(503, "The assistant is busy. Please try again shortly.", "ASSISTANT_BUSY");
    }
    if (local) chatInProgress = true; else openAiInProgress = true;
    try {
      let reservation: { day: Date } | undefined;
      if (!local) {
        const reservations = await prisma.$queryRaw<{ day: Date }[]>`
          INSERT INTO "ai_daily_usage" ("day", "requests")
          VALUES ((CURRENT_TIMESTAMP AT TIME ZONE 'UTC')::date, 1)
          ON CONFLICT ("day") DO UPDATE SET "requests" = "ai_daily_usage"."requests" + 1
          WHERE "ai_daily_usage"."requests" < ${config.OPENAI_DAILY_REQUEST_LIMIT}
          RETURNING "day"
        `;
        reservation = reservations[0];
        if (!reservation) throw new HttpError(429, "The daily assistant limit has been reached. Please use the enquiry form.", "ASSISTANT_DAILY_LIMIT");
      }
      const lastMessage = messages.at(-1);
      if (!lastMessage) throw new HttpError(400, "A visitor message is required.", "INVALID_MESSAGE");
      const terms = [...new Set(lastMessage.content.match(/[\p{L}\p{N}]{3,}/gu) ?? [])].slice(0, 5);
      const entries = terms.length === 0 ? [] : await prisma.contentEntry.findMany({
        where: {
          status: "PUBLISHED",
          publishedAt: { lte: new Date() },
          aiApproved: true,
          OR: terms.flatMap((term) => [
            { title: { contains: term, mode: "insensitive" as const } },
            { body: { contains: term, mode: "insensitive" as const } },
          ]),
        },
        select: { kind: true, slug: true, title: true, body: true },
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
        take: 4,
      }).catch((error: unknown) => {
        console.error("Assistant knowledge lookup failed:", error instanceof Error ? error.name : "unknown error");
        throw new HttpError(503, "The assistant is unavailable. Please use the enquiry form.", "ASSISTANT_UNAVAILABLE");
      });
      const knowledge = entries.map((entry) => ({
        title: entry.title,
        url: `/${entry.kind === "BLOG" ? "blog" : "faq"}/${entry.slug}`,
        excerpt: entry.body.slice(0, 800),
      }));
      if (local) {
        const services = await fetchPublishedServices(config.AI_PUBLIC_SITE_URL);
        const reply = await requestHomepageReply(messages, config.AI_BASE_URL, config.AI_MODEL, services, knowledge);
        response.set("Cache-Control", "no-store");
        response.json({ data: { reply, citations: [], sources: [{ title: "AaryaCloud services", url: "/services" }, ...knowledge.map(({ title, url }) => ({ title, url }))] } });
        return;
      }
      if (!config.OPENAI_API_KEY || !config.OPENAI_MODEL || !reservation) throw new HttpError(503, "The assistant is unavailable.", "ASSISTANT_UNAVAILABLE");
      const { reply, usage, citations } = await requestOpenAiReply(messages, config.OPENAI_API_KEY, config.OPENAI_MODEL, knowledge, webSearchConsent);
      if (usage) {
        await prisma.aiDailyUsage.update({
          where: { day: reservation.day },
          data: {
            measuredRequests: { increment: 1 },
            inputTokens: { increment: usage.input_tokens },
            outputTokens: { increment: usage.output_tokens },
          },
        });
      }
      response.set("Cache-Control", "no-store");
      response.json({ data: { reply, citations, sources: knowledge.map(({ title, url }) => ({ title, url })) } });
    } finally {
      if (local) chatInProgress = false; else openAiInProgress = false;
    }
  }),
);

router.get(
  "/admin/ai-usage",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (_request, response) => {
    const usage = await prisma.aiDailyUsage.findMany({ orderBy: { day: "desc" }, take: 30 });
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { usage, dailyRequestLimit: config.OPENAI_DAILY_REQUEST_LIMIT, estimatedCost: null } });
  }),
);

router.post(
  "/leads",
  asyncRoute(async (request, response) => {
    const input = leadInputSchema.parse(request.body);
    await prisma.lead.create({
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        company: input.company,
        service: input.service,
        message: input.message,
        source: input.source,
        consentAt: new Date(),
      },
    });
    response.set("Cache-Control", "no-store");
    response.status(201).json({ data: { received: true } });
  }),
);

router.get(
  "/admin/leads",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.lead.count(),
    ]);
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { leads, total, page, pageSize } });
  }),
);

router.patch(
  "/admin/leads/:id",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const input = leadStatusSchema.parse(request.body);
    const lead = await prisma.$transaction(async (transaction) => {
      const terminal = input.status === "CLOSED" || input.status === "CONVERTED";
      if (terminal) {
        await transaction.lead.updateMany({
          where: { id, status: { notIn: ["CLOSED", "CONVERTED"] } },
          data: { status: input.status, closedAt: new Date() },
        });
      }
      const updated = await transaction.lead.update({
        where: { id },
        data: terminal ? { status: input.status } : { status: input.status, closedAt: null },
      });
      await transaction.adminAudit.create({
        data: { actorId: request.auth!.userId, action: `lead.status.${input.status}`, entityId: id },
      });
      return updated;
    });
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { lead } });
  }),
);

router.get(
  "/admin/lead-analytics",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (_request, response) => {
    const [bySource, byStatus] = await Promise.all([
      prisma.lead.groupBy({ by: ["source"], _count: { _all: true } }),
      prisma.lead.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { bySource, byStatus } });
  }),
);

router.get(
  "/admin/content",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const [entries, total] = await Promise.all([
      prisma.contentEntry.findMany({ orderBy: [{ updatedAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
      prisma.contentEntry.count(),
    ]);
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { entries, total, page, pageSize } });
  }),
);

router.post(
  "/admin/content",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const input = contentInputSchema.parse(request.body);
    const entry = await prisma.$transaction(async (transaction) => {
      const created = await transaction.contentEntry.create({ data: input });
      await transaction.adminAudit.create({ data: { actorId: request.auth!.userId, action: "content.create", entityId: created.id } });
      return created;
    });
    response.set("Cache-Control", "private, no-store");
    response.status(201).json({ data: { entry } });
  }),
);

router.put(
  "/admin/content/:id",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const { version, data: input } = z.object({
      version: z.number().int().positive(),
      data: contentInputSchema,
    }).strict().parse(request.body);
    const entry = await prisma.$transaction(async (transaction) => {
      const result = await transaction.contentEntry.updateMany({ where: { id, version }, data: { ...input, aiApproved: false, version: { increment: 1 } } });
      if (result.count === 0) throw new HttpError(409, "Content changed or no longer exists. Reload before editing it.", "CONTENT_EDIT_STALE");
      const updated = await transaction.contentEntry.findUniqueOrThrow({ where: { id } });
      await transaction.adminAudit.create({ data: { actorId: request.auth!.userId, action: "content.update", entityId: id } });
      return updated;
    });
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { entry } });
  }),
);

router.post(
  "/admin/content/:id/ai-approval",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const { approved, version } = aiApprovalSchema.parse(request.body);
    const entry = await prisma.$transaction(async (transaction) => {
      const result = await transaction.contentEntry.updateMany({ where: { id, version }, data: { aiApproved: approved, version: { increment: 1 } } });
      if (result.count === 0) throw new HttpError(409, "Content changed or no longer exists. Reload before reviewing it.", "CONTENT_REVIEW_STALE");
      const updated = await transaction.contentEntry.findUniqueOrThrow({ where: { id } });
      await transaction.adminAudit.create({ data: { actorId: request.auth!.userId, action: approved ? "content.ai_approve" : "content.ai_revoke", entityId: id } });
      return updated;
    });
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { entry } });
  }),
);

router.get(
  "/admin/audit",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const [entries, total] = await Promise.all([
      prisma.adminAudit.findMany({ orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * pageSize, take: pageSize }),
      prisma.adminAudit.count(),
    ]);
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { entries, total, page, pageSize } });
  }),
);

router.get(
  "/content",
  asyncRoute(async (request, response) => {
    const query = z.object({
      kind: z.enum(["BLOG", "FAQ"]),
      q: z.string().trim().min(1).max(100).optional(),
      page: z.coerce.number().int().min(1).default(1),
      pageSize: z.coerce.number().int().min(1).max(100).default(20),
    }).parse(request.query);
    const where = {
      kind: query.kind,
      status: "PUBLISHED" as const,
      publishedAt: { lte: new Date() },
      ...(query.q ? { OR: [{ title: { contains: query.q, mode: "insensitive" as const } }, { body: { contains: query.q, mode: "insensitive" as const } }] } : {}),
    };
    const select = {
      kind: true, slug: true, title: true, body: true, publishedAt: true, authorName: true,
      authorBio: true, category: true, tags: true, featuredImageUrl: true, seoTitle: true,
      seoDescription: true, serviceSlug: true,
    } as const;
    const [entries, total] = await Promise.all([
      prisma.contentEntry.findMany({ where, select, orderBy: [{ publishedAt: "desc" }, { id: "desc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
      prisma.contentEntry.count({ where }),
    ]);
    response.set("Cache-Control", "no-store");
    response.json({ data: { entries, total, page: query.page, pageSize: query.pageSize } });
  }),
);

router.get(
  "/content/:kind/:slug",
  asyncRoute(async (request, response) => {
    const kind = z.enum(["BLOG", "FAQ"]).parse(request.params.kind);
    const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(160).parse(request.params.slug);
    const entry = await prisma.contentEntry.findFirst({
      where: { kind, slug, status: "PUBLISHED", publishedAt: { lte: new Date() } },
      select: {
        kind: true, slug: true, title: true, body: true, publishedAt: true, authorName: true,
        authorBio: true, category: true, tags: true, featuredImageUrl: true, seoTitle: true,
        seoDescription: true, serviceSlug: true,
      },
    });
    if (!entry) throw new HttpError(404, "Content not found.", "NOT_FOUND");
    response.set("Cache-Control", "no-store");
    response.json({ data: { entry } });
  }),
);

router.post(
  "/chat",
  asyncRoute(async (request, response) => {
    const { messages } = chatRequestSchema.parse(request.body);
    if (chatInProgress) {
      throw new HttpError(503, "The assistant is busy. Please try again shortly.", "CHAT_BUSY");
    }

    chatInProgress = true;
    try {
      const reply = await requestChatReply(messages, config.AI_BASE_URL, config.AI_MODEL);
      response.set("Cache-Control", "no-store");
      response.json({ data: { reply } });
    } finally {
      chatInProgress = false;
    }
  }),
);

router.post("/auth/signup", authRoutes.signup);
router.post("/auth/login", authRoutes.login);
router.post("/auth/refresh", authRoutes.refresh);
router.post("/auth/logout", authRoutes.logout);
router.post("/auth/forgot-password", authRoutes.forgotPassword);
router.post("/auth/reset-password", authRoutes.resetPassword);

router.get(
  "/auth/me",
  requireAuth,
  asyncRoute(async (request, response) => {
    const user = await prisma.user.findUnique({
      where: { id: request.auth!.userId },
      select: {
        id: true,
        email: true,
        name: true,
        organization: true,
        role: true,
        engineerProfile: true,
        createdAt: true,
      },
    });
    if (!user) throw new HttpError(404, "Account not found.", "NOT_FOUND");
    response.json({ data: { user } });
  }),
);

router.get(
  "/admin/dashboard",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (_request, response) => {
    const periods = dashboardMonths(new Date());

    const [clients, talent, verifiedTalent, tickets, statusGroups, recentTickets, recentTalent, monthly] =
      await Promise.all([
        prisma.user.count({ where: { role: RoleEnum.CLIENT } }),
        prisma.engineerProfile.count(),
        prisma.engineerProfile.count({ where: { verified: true } }),
        prisma.ticket.count(),
        prisma.ticket.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.ticket.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true, reference: true, title: true, status: true, createdAt: true,
            owner: { select: { name: true } },
          },
        }),
        prisma.engineerProfile.findMany({
          orderBy: { createdAt: "desc" },
          take: 8,
          select: {
            id: true, mastery: true, verified: true, createdAt: true,
            user: { select: { name: true } },
          },
        }),
        Promise.all(periods.map(async ({ start, end }) => {
          const createdAt = { gte: start, lt: end };
          const [newClients, newTalent, newTickets] = await Promise.all([
            prisma.user.count({ where: { role: RoleEnum.CLIENT, createdAt } }),
            prisma.engineerProfile.count({ where: { createdAt } }),
            prisma.ticket.count({ where: { createdAt } }),
          ]);
          return {
            month: start.toISOString().slice(0, 7),
            clients: newClients,
            talent: newTalent,
            tickets: newTickets,
          };
        })),
      ]);

    response.set("Cache-Control", "private, no-store");
    response.json({
      data: {
        totals: { clients, talent, verifiedTalent, tickets },
        ticketsByStatus: ticketStatuses.map((status) => ({
          status,
          count: statusGroups.find((group) => group.status === status)?._count._all ?? 0,
        })),
        monthly,
        recentTickets,
        recentTalent,
      },
    });
  }),
);

router.patch(
  "/users/me",
  requireAuth,
  asyncRoute(async (request, response) => {
    const input = profileSchema.parse(request.body);
    if (Object.keys(input).length === 0) {
      throw new HttpError(400, "Provide at least one profile field.", "EMPTY_UPDATE");
    }
    const user = await prisma.user.update({
      where: { id: request.auth!.userId },
      data: input,
      select: { id: true, email: true, name: true, organization: true, role: true },
    });
    response.json({ data: { user } });
  }),
);

router.post(
  "/ndas",
  requireAuth,
  asyncRoute(async (request, response) => {
    const input = ndaSchema.parse(request.body);
    const documentHash = createHash("sha256")
      .update(NDA_DOCUMENT_TEXT)
      .digest("hex");
    const nda = await prisma.ndaAgreement.create({
      data: {
        userId: request.auth!.userId,
        signerName: input.signerName,
        organization: input.organization,
        documentVersion: NDA_DOCUMENT_VERSION,
        documentHash,
        ipAddress: request.ip,
        userAgent: request.get("user-agent")?.slice(0, 500),
      },
      select: {
        id: true,
        signerName: true,
        organization: true,
        documentVersion: true,
        signedAt: true,
      },
    });
    response.status(201).json({ data: { nda } });
  }),
);

router.get(
  "/ndas/me",
  requireAuth,
  asyncRoute(async (request, response) => {
    const ndas = await prisma.ndaAgreement.findMany({
      where: request.auth!.role === RoleEnum.ADMIN ? {} : { userId: request.auth!.userId },
      orderBy: { signedAt: "desc" },
      select: {
        id: true,
        ticketId: true,
        signerName: true,
        organization: true,
        documentVersion: true,
        signedAt: true,
      },
    });
    response.json({ data: { ndas } });
  }),
);

router.post(
  "/tickets",
  requireAuth,
  requireRole(RoleEnum.CLIENT, RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    if (request.auth!.role !== RoleEnum.ADMIN) {
      const signedNda = await prisma.ndaAgreement.findFirst({
        where: { userId: request.auth!.userId },
        select: { id: true },
      });
      if (!signedNda) {
        throw new HttpError(403, "Sign the NDA before submitting a requirement.", "NDA_REQUIRED");
      }
    }
    const input = ticketCreateSchema.parse(request.body);
    const ticket = await prisma.ticket.create({
      data: {
        ...input,
        ownerId: request.auth!.userId,
        milestones: {
          create: [
            { name: "Initiation & Kick-off", percentage: 30, amountCents: Math.round(input.budgetCents * 0.3) },
            { name: "Delivery & UAT", percentage: 40, amountCents: Math.round(input.budgetCents * 0.4) },
            { name: "Security Sign-off", percentage: 30, amountCents: input.budgetCents - Math.round(input.budgetCents * 0.3) - Math.round(input.budgetCents * 0.4) },
          ],
        },
      },
      include: { milestones: true },
    });
    response.status(201).json({ data: { ticket } });
  }),
);

router.get(
  "/tickets",
  requireAuth,
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const querySchema = z.object({
      q: z.string().trim().max(160).optional(),
      status: z.enum(ticketStatuses).optional(),
      industry: z.enum(industries).optional(),
      domain: z.enum(domains).optional(),
      sort: z.enum(["createdAt", "budgetCents", "status"]).default("createdAt"),
      order: z.enum(["asc", "desc"]).default("desc"),
    });
    const query = querySchema.parse(request.query);
    const where = {
      ...(request.auth!.role === RoleEnum.ADMIN ? {} : { ownerId: request.auth!.userId }),
      ...(query.status ? { status: query.status as TicketStatus } : {}),
      ...(query.industry ? { industry: query.industry } : {}),
      ...(query.domain ? { domain: query.domain } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: "insensitive" as const } },
              { description: { contains: query.q, mode: "insensitive" as const } },
              { reference: { contains: query.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const [tickets, total] = await prisma.$transaction([
      prisma.ticket.findMany({
        where,
        include: { milestones: true, owner: { select: { id: true, name: true } } },
        orderBy: { [query.sort]: query.order },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.ticket.count({ where }),
    ]);
    response.json({
      data: { tickets },
      meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    });
  }),
);

router.get(
  "/tickets/:id",
  requireAuth,
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        milestones: true,
        nda: true,
        engagements: { include: { engineerProfile: { include: { user: { select: { id: true, name: true } } } } } },
      },
    });
    if (!ticket) throw new HttpError(404, "Ticket not found.", "NOT_FOUND");
    assertTicketAccess(ticket, request.auth!.userId, request.auth!.role);
    response.json({ data: { ticket } });
  }),
);

router.patch(
  "/tickets/:id",
  requireAuth,
  requireRole(RoleEnum.CLIENT, RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const current = await prisma.ticket.findUnique({ where: { id }, select: { ownerId: true, status: true } });
    if (!current) throw new HttpError(404, "Ticket not found.", "NOT_FOUND");
    assertTicketAccess(current, request.auth!.userId, request.auth!.role);
    const input = z
      .object({
        title: z.string().trim().min(4).max(240).optional(),
        description: z.string().trim().min(10).max(4000).optional(),
        location: z.string().trim().min(2).max(160).optional(),
        status: z.enum(ticketStatuses).optional(),
      })
      .parse(request.body);
    if (request.auth!.role !== RoleEnum.ADMIN && input.status) {
      throw new HttpError(403, "Only administrators can change ticket status.", "FORBIDDEN");
    }
    if (Object.keys(input).length === 0) {
      throw new HttpError(400, "Provide at least one ticket field.", "EMPTY_UPDATE");
    }
    const ticket = await prisma.ticket.update({ where: { id }, data: input });
    response.json({ data: { ticket } });
  }),
);

router.delete(
  "/tickets/:id",
  requireAuth,
  requireRole(RoleEnum.CLIENT, RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const ticket = await prisma.ticket.findUnique({ where: { id }, select: { ownerId: true, status: true } });
    if (!ticket) throw new HttpError(404, "Ticket not found.", "NOT_FOUND");
    assertTicketAccess(ticket, request.auth!.userId, request.auth!.role);
    if (ticket.status !== TicketStatusEnum.OPEN && request.auth!.role !== RoleEnum.ADMIN) {
      throw new HttpError(409, "Only open tickets can be deleted.", "TICKET_NOT_OPEN");
    }
    await prisma.ticket.delete({ where: { id } });
    response.status(204).end();
  }),
);

router.get(
  "/engineers",
  requireAuth,
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const query = z
      .object({
        q: z.string().trim().max(160).optional(),
        mastery: z.string().trim().max(80).optional(),
        workMode: z.string().trim().max(80).optional(),
        verified: z.enum(["true", "false"]).optional(),
        sort: z.enum(["experience", "createdAt"]).default("experience"),
        order: z.enum(["asc", "desc"]).default("desc"),
      })
      .parse(request.query);
    const where = {
      ...(request.auth!.role === RoleEnum.ADMIN ? {} : { verified: true }),
      ...(query.mastery ? { mastery: query.mastery } : {}),
      ...(query.workMode ? { workMode: query.workMode } : {}),
      ...(request.auth!.role === RoleEnum.ADMIN && query.verified
        ? { verified: query.verified === "true" }
        : {}),
      ...(query.q
        ? {
            user: {
              name: { contains: query.q, mode: "insensitive" as const },
            },
          }
        : {}),
    };
    const [engineers, total] = await prisma.$transaction([
      prisma.engineerProfile.findMany({
        where,
        include: { user: { select: { id: true, name: true } } },
        orderBy: { [query.sort]: query.order },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.engineerProfile.count({ where }),
    ]);
    response.json({
      data: { engineers },
      meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    });
  }),
);

router.get(
  "/engineers/me",
  requireAuth,
  requireRole(RoleEnum.ENGINEER),
  asyncRoute(async (request, response) => {
    const profile = await prisma.engineerProfile.findUnique({
      where: { userId: request.auth!.userId },
    });
    response.json({ data: { profile } });
  }),
);

router.put(
  "/engineers/me",
  requireAuth,
  requireRole(RoleEnum.ENGINEER),
  asyncRoute(async (request, response) => {
    const input = engineerSchema.parse(request.body);
    const profile = await prisma.engineerProfile.upsert({
      where: { userId: request.auth!.userId },
      create: {
        userId: request.auth!.userId,
        mastery: input.mastery,
        experience: input.experience,
        workMode: input.workMode,
        ndaPledged: input.ndaPledged,
      },
      update: {
        mastery: input.mastery,
        experience: input.experience,
        workMode: input.workMode,
        ndaPledged: input.ndaPledged,
        verified: false,
        reviewVersion: { increment: 1 },
      },
    });
    response.json({ data: { profile } });
  }),
);

router.patch(
  "/engineers/:id/verification",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const input = z.object({
      verified: z.boolean(),
      expectedVersion: z.number().int().positive().optional(),
    }).parse(request.body);
    const profile = await prisma.$transaction(async (transaction) => {
      if (input.expectedVersion !== undefined) {
        const result = await transaction.engineerProfile.updateMany({
          where: { id, reviewVersion: input.expectedVersion },
          data: { verified: input.verified, reviewVersion: { increment: 1 } },
        });
        if (result.count === 0) {
          throw new HttpError(409, "The profile changed or no longer exists. Reload before reviewing it.", "PROFILE_REVIEW_STALE");
        }
      } else {
        await transaction.engineerProfile.update({ where: { id }, data: { verified: input.verified, reviewVersion: { increment: 1 } } });
      }
      const updated = await transaction.engineerProfile.findUniqueOrThrow({ where: { id } });
      await transaction.adminAudit.create({
        data: { actorId: request.auth!.userId, action: input.verified ? "talent.verify" : "talent.revoke", entityId: id },
      });
      return updated;
    });
    response.set("Cache-Control", "private, no-store");
    response.json({ data: { profile } });
  }),
);

router.post(
  "/tickets/:id/engagements",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const ticketId = uuid.parse(request.params.id);
    const input = z.object({ engineerProfileId: uuid }).parse(request.body);
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new HttpError(404, "Ticket not found.", "NOT_FOUND");
    const engineer = await prisma.engineerProfile.findUnique({
      where: { id: input.engineerProfileId },
      include: { user: true },
    });
    if (!engineer || !engineer.verified) {
      throw new HttpError(404, "Verified engineer not found.", "ENGINEER_NOT_FOUND");
    }
    const engagement = await prisma.$transaction(async (transaction) => {
      const created = await transaction.engagement.create({
        data: {
          ticketId,
          engineerProfileId: engineer.id,
          invitedById: request.auth!.userId,
        },
      });
      await transaction.notification.create({
        data: {
          userId: engineer.userId,
          title: "New project invitation",
          body: `You have been invited to project ${ticket.reference}.`,
        },
      });
      return created;
    });
    response.status(201).json({ data: { engagement } });
  }),
);

router.get(
  "/notifications",
  requireAuth,
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const [notifications, total, unread] = await prisma.$transaction([
      prisma.notification.findMany({
        where: { userId: request.auth!.userId },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.notification.count({ where: { userId: request.auth!.userId } }),
      prisma.notification.count({ where: { userId: request.auth!.userId, readAt: null } }),
    ]);
    response.json({
      data: { notifications, unread },
      meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    });
  }),
);

router.patch(
  "/notifications/:id/read",
  requireAuth,
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const result = await prisma.notification.updateMany({
      where: { id, userId: request.auth!.userId },
      data: { readAt: new Date() },
    });
    if (!result.count) throw new HttpError(404, "Notification not found.", "NOT_FOUND");
    response.json({ data: { read: true } });
  }),
);

mkdirSync(config.UPLOAD_DIR, { recursive: true });
const acceptedMimeTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const upload = multer({
  storage: multer.diskStorage({
    destination: config.UPLOAD_DIR,
    filename: (_request, file, callback) => {
      callback(null, randomUUID());
    },
  }),
  limits: { fileSize: config.MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!acceptedMimeTypes.has(file.mimetype)) {
      callback(new HttpError(415, "Upload a PDF, PNG, JPEG or DOCX file.", "UNSUPPORTED_FILE_TYPE"));
      return;
    }
    callback(null, true);
  },
});

router.post(
  "/uploads",
  requireAuth,
  upload.single("file"),
  asyncRoute(async (request, response) => {
    if (!request.file) throw new HttpError(400, "Choose a file to upload.", "FILE_REQUIRED");
    const record = await prisma.upload.create({
      data: {
        userId: request.auth!.userId,
        originalName: request.file.originalname.replace(/[^\w.\- ]/g, "_").slice(0, 255),
        storageKey: request.file.filename,
        mimeType: request.file.mimetype,
        sizeBytes: request.file.size,
      },
      select: {
        id: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    });
    response.status(201).json({ data: { upload: record } });
  }),
);

router.get(
  "/uploads/:id",
  requireAuth,
  asyncRoute(async (request, response) => {
    const id = uuid.parse(request.params.id);
    const record = await prisma.upload.findUnique({ where: { id } });
    if (!record || (record.userId !== request.auth!.userId && request.auth!.role !== RoleEnum.ADMIN)) {
      throw new HttpError(404, "File not found.", "NOT_FOUND");
    }
    response.download(join(config.UPLOAD_DIR, record.storageKey), record.originalName);
  }),
);

router.get(
  "/admin/users",
  requireAuth,
  requireRole(RoleEnum.ADMIN),
  asyncRoute(async (request, response) => {
    const { page, pageSize } = getPagination(request);
    const query = z
      .object({
        q: z.string().trim().max(160).optional(),
        role: z.nativeEnum(RoleEnum).optional(),
        sort: z.enum(["createdAt", "email", "name"]).default("createdAt"),
        order: z.enum(["asc", "desc"]).default("desc"),
      })
      .parse(request.query);
    const where = {
      ...(query.role ? { role: query.role } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: "insensitive" as const } },
              { email: { contains: query.q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, organization: true, role: true, createdAt: true },
        orderBy: { [query.sort]: query.order },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    response.json({
      data: { users },
      meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    });
  }),
);

