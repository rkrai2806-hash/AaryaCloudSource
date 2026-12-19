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

router.get("/health", (_request, response) => {
  response.json({ data: { status: "ok" } });
});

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
    const input = z.object({ verified: z.boolean() }).parse(request.body);
    const profile = await prisma.engineerProfile.update({
      where: { id },
      data: { verified: input.verified },
    });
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

