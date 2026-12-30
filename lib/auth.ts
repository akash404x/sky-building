import { cache } from "react";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getEnv } from "@/lib/env";

const SESSION_COOKIE_NAME = "sb_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  preferredLanguage: string;
  themePreference: string;
  mustChangePassword?: boolean;
  profileCompleted?: boolean;
  tenantId?: string | null;
  staffId?: string | null;
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getEnv().AUTH_SECRET);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionUser): Promise<string> {
  return new SignJWT({
    sub: payload.id,
    email: payload.email,
    fullName: payload.fullName,
    role: payload.role,
    preferredLanguage: payload.preferredLanguage,
    themePreference: payload.themePreference,
    tenantId: payload.tenantId ?? null,
    staffId: payload.staffId ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || !payload.email || !payload.role) return null;
    return {
      id: String(payload.sub),
      email: String(payload.email),
      fullName: String(payload.fullName ?? ""),
      role: payload.role as UserRole,
      preferredLanguage: String(payload.preferredLanguage ?? "en"),
      themePreference: String(payload.themePreference ?? "dark"),
      tenantId: payload.tenantId ? String(payload.tenantId) : null,
      staffId: payload.staffId ? String(payload.staffId) : null,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: SessionUser): Promise<void> {
  const token = await signSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: decoded.id },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      profileCompleted: true,
      preferredLanguage: true,
      themePreference: true,
      tenantProfile: { select: { id: true } },
      staffProfile: { select: { id: true } },
    },
  });

  if (!dbUser || !dbUser.isActive) return null;

  return {
    id: dbUser.id,
    email: dbUser.email,
    fullName: dbUser.fullName,
    role: dbUser.role,
    preferredLanguage: dbUser.preferredLanguage,
    themePreference: dbUser.themePreference,
    mustChangePassword: dbUser.mustChangePassword,
    profileCompleted: dbUser.profileCompleted,
    tenantId: dbUser.tenantProfile?.id ?? null,
    staffId: dbUser.staffProfile?.id ?? null,
  };
});

export function isAdminRole(role: UserRole): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export async function requireAuth(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  return user;
}

export async function requireRoles(allowedRoles: UserRole[]): Promise<SessionUser> {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    await recordAuditLog({
      actorId: user.id,
      actorRole: user.role,
      action: "UNAUTHORIZED_ACCESS_ATTEMPT",
      entityType: "RouteOrAction",
      reason: `Role ${user.role} attempted action requiring ${allowedRoles.join(", ")}`,
    });
    throw new AuthError("Forbidden: insufficient permissions", 403);
  }
  return user;
}

export function assertTenantAccess(user: SessionUser, targetTenantId: string): void {
  if (isAdminRole(user.role)) return;
  if (user.role === "TENANT" && user.tenantId === targetTenantId) return;
  throw new AuthError("Forbidden: cannot access another tenant's records", 403);
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
  }
}

export async function recordAuditLog(params: {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  previousValue?: unknown;
  newValue?: unknown;
  reason?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorRole: params.actorRole ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        previousValue: params.previousValue ? (params.previousValue as object) : undefined,
        newValue: params.newValue ? (params.newValue as object) : undefined,
        reason: params.reason ?? null,
      },
    });
  } catch (err) {
    console.error("[audit] Failed to record audit log:", err);
  }
}
