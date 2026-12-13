import { randomBytes, createHash } from "node:crypto";
import type { CookieOptions, Request, Response } from "express";
import type { Role } from "@prisma/client";
import pkg from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import { z } from "zod";
import { config, isProduction } from "./config.js";
import { prisma } from "./db.js";
import { asyncRoute, HttpError } from "./http.js";
import { loginSchema, signupSchema } from "./validation.js";

const { Role: RoleEnum } = pkg;

const accessCookie = "ac_access";
const refreshCookie = "ac_refresh";
const ACCESS_TTL_SECONDS = 15 * 60;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
  path: "/",
};

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
});
const resetPasswordSchema = z.object({
  token: z.string().min(32).max(200),
  password: z.string().min(12).max(128),
});

declare module "express-serve-static-core" {
  interface Request {
    auth?: { userId: string; role: Role };
  }
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function setSessionCookies(response: Response, accessToken: string, refreshToken: string) {
  response.cookie(accessCookie, accessToken, {
    ...cookieOptions,
    maxAge: ACCESS_TTL_SECONDS * 1000,
  });
  response.cookie(refreshCookie, refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TTL_MS,
  });
}

function clearSessionCookies(response: Response) {
  response.clearCookie(accessCookie, cookieOptions);
  response.clearCookie(refreshCookie, cookieOptions);
}

export async function createSession(userId: string, role: Role, response: Response) {
  const accessToken = jwt.sign({ sub: userId, role }, config.ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TTL_SECONDS,
    issuer: "aaryacloud-api",
    audience: "aaryacloud-web",
  });
  const refreshToken = randomBytes(48).toString("base64url");
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });
  setSessionCookies(response, accessToken, refreshToken);
}

export function requireAuth(request: Request, _response: Response, next: (error?: unknown) => void) {
  const bearer = request.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  const token = request.cookies?.[accessCookie] ?? bearer;
  if (!token) {
    next(new HttpError(401, "Authentication is required.", "UNAUTHENTICATED"));
    return;
  }
  try {
    const payload = jwt.verify(token, config.ACCESS_TOKEN_SECRET, {
      issuer: "aaryacloud-api",
      audience: "aaryacloud-web",
    });
    if (
      typeof payload === "string" ||
      typeof payload.sub !== "string" ||
      !Object.values(RoleEnum).includes(payload.role as Role)
    ) {
      throw new Error("Invalid token claims.");
    }
    request.auth = { userId: payload.sub, role: payload.role as Role };
    next();
  } catch {
    next(new HttpError(401, "Session expired. Please sign in again.", "INVALID_TOKEN"));
  }
}

export function requireRole(...roles: Role[]) {
  return (request: Request, _response: Response, next: (error?: unknown) => void) => {
    if (!request.auth || !roles.includes(request.auth.role)) {
      next(new HttpError(403, "You do not have permission to perform this action.", "FORBIDDEN"));
      return;
    }
    next();
  };
}

export const authRoutes = {
  signup: asyncRoute(async (request, response) => {
    const input = signupSchema.parse(request.body);
    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        name: input.name,
        organization: input.organization,
        role: input.role,
        ...(input.role === "ENGINEER"
          ? {
              engineerProfile: {
                create: {
                  mastery: "Cloud",
                  experience: 1,
                  workMode: "Full-Time",
                },
              },
            }
          : {}),
      },
      select: { id: true, email: true, name: true, organization: true, role: true },
    });
    await createSession(user.id, user.role, response);
    response.status(201).json({ data: { user } });
  }),

  login: asyncRoute(async (request, response) => {
    const input = loginSchema.parse(request.body);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw new HttpError(401, "Email or password is incorrect.", "INVALID_CREDENTIALS");
    }
    await createSession(user.id, user.role, response);
    response.json({
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          organization: user.organization,
          role: user.role,
        },
      },
    });
  }),

  refresh: asyncRoute(async (request, response) => {
    const oldToken = request.cookies?.[refreshCookie];
    if (typeof oldToken !== "string") {
      throw new HttpError(401, "Refresh session is missing.", "UNAUTHENTICATED");
    }
    const tokenHash = hashToken(oldToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, role: true } } },
    });
    if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
      clearSessionCookies(response);
      throw new HttpError(401, "Refresh session is invalid or expired.", "INVALID_REFRESH_TOKEN");
    }
    const newRefreshToken = randomBytes(48).toString("base64url");
    const accessToken = jwt.sign(
      { sub: stored.user.id, role: stored.user.role },
      config.ACCESS_TOKEN_SECRET,
      {
        expiresIn: ACCESS_TTL_SECONDS,
        issuer: "aaryacloud-api",
        audience: "aaryacloud-web",
      },
    );
    const rotated = await prisma.$transaction(async (transaction) => {
      const revoke = await transaction.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      });
      if (!revoke.count) return false;
      await transaction.refreshToken.create({
        data: {
          tokenHash: hashToken(newRefreshToken),
          userId: stored.user.id,
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        },
      });
      return true;
    });
    if (!rotated) {
      clearSessionCookies(response);
      throw new HttpError(401, "Refresh session has already been used.", "INVALID_REFRESH_TOKEN");
    }
    setSessionCookies(response, accessToken, newRefreshToken);
    response.json({ data: { refreshed: true } });
  }),

  logout: asyncRoute(async (request, response) => {
    const refreshToken = request.cookies?.[refreshCookie];
    if (typeof refreshToken === "string") {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: hashToken(refreshToken), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    clearSessionCookies(response);
    response.status(204).end();
  }),

  forgotPassword: asyncRoute(async (request, response) => {
    const input = forgotPasswordSchema.parse(request.body);
    if (config.NODE_ENV === "production" && !config.SMTP_URL) {
      throw new HttpError(503, "Password recovery email is not configured.", "EMAIL_NOT_CONFIGURED");
    }
    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, email: true },
    });
    if (user) {
      const token = randomBytes(48).toString("base64url");
      await prisma.$transaction([
        prisma.passwordResetToken.updateMany({
          where: { userId: user.id, usedAt: null },
          data: { usedAt: new Date() },
        }),
        prisma.passwordResetToken.create({
          data: {
            tokenHash: hashToken(token),
            userId: user.id,
            expiresAt: new Date(Date.now() + 60 * 60 * 1000),
          },
        }),
      ]);
      if (config.SMTP_URL) {
        const transport = nodemailer.createTransport(config.SMTP_URL);
        const resetUrl = new URL("/reset-password", config.WEB_APP_URL);
        resetUrl.searchParams.set("token", token);
        await transport.sendMail({
          from: config.MAIL_FROM,
          to: user.email,
          subject: "Reset your Aaryacloud password",
          text: `Use this link within one hour to reset your password: ${resetUrl.toString()}`,
        });
      } else if (config.NODE_ENV === "development") {
        console.info(
          `Development password reset link for ${user.email}: ${new URL(`/reset-password?token=${token}`, config.WEB_APP_URL)}`,
        );
      }
    }
    response.json({
      data: {
        message: "If an account exists for that email, a password reset link will be sent.",
      },
    });
  }),

  resetPassword: asyncRoute(async (request, response) => {
    const input = resetPasswordSchema.parse(request.body);
    const tokenHash = hashToken(input.token);
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { id: true, userId: true, expiresAt: true, usedAt: true },
    });
    if (!resetToken || resetToken.usedAt || resetToken.expiresAt <= new Date()) {
      throw new HttpError(400, "Reset link is invalid or expired.", "INVALID_RESET_TOKEN");
    }
    const passwordHash = await bcrypt.hash(input.password, 12);
    const reset = await prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordResetToken.updateMany({
        where: {
          id: resetToken.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date() },
      });
      if (!consumed.count) return false;
      await transaction.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash },
      });
      await transaction.refreshToken.updateMany({
        where: { userId: resetToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return true;
    });
    if (!reset) {
      throw new HttpError(400, "Reset link is invalid or expired.", "INVALID_RESET_TOKEN");
    }
    clearSessionCookies(response);
    response.json({ data: { message: "Password reset successful. Please sign in." } });
  }),
};
