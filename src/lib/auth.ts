import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./db";
import type { UserRole } from "./brand";

export const SESSION_COOKIE_NAME = "ko_session";
const BCRYPT_ROUNDS = 12;

export function getSessionTtlMs(): number {
  const days = Number(process.env.SESSION_TTL_DAYS || "14");
  const safeDays = Number.isFinite(days) && days > 0 && days <= 90 ? days : 14;
  return safeDays * 24 * 60 * 60 * 1000;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(
  userId: string,
  userAgent?: string | null
): Promise<{ token: string; expiresAt: Date }> {
  const token = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + getSessionTtlMs());

  await prisma.session.create({
    data: {
      tokenHash,
      userId,
      userAgent: userAgent ? userAgent.slice(0, 255) : null,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return { token, expiresAt };
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    const tokenHash = hashSessionToken(token);
    await prisma.session.deleteMany({ where: { tokenHash } });
  }

  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { userId } });
}

export type SafeUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  avatarUrl: string | null;
  bio: string | null;
  occupation: string | null;
  city: string | null;
  gender: string | null;
  foodPreference: string | null;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
};

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  avatarUrl: true,
  bio: true,
  occupation: true,
  city: true,
  gender: true,
  foodPreference: true,
  isVerified: true,
  isActive: true,
  createdAt: true,
} as const;

export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token || token.length < 20) return null;

  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: { select: safeUserSelect },
    },
  });

  if (!session) return null;

  if (session.expiresAt < new Date() || !session.user.isActive) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  return session.user;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export function hasAnyRole(userRole: string, allowed: UserRole[]): boolean {
  return allowed.includes(userRole as UserRole);
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Authentication required", 401);
  return user;
}

export async function requireRoles(allowed: UserRole[]): Promise<SafeUser> {
  const user = await requireUser();
  if (!hasAnyRole(user.role, allowed)) {
    throw new AuthError("Insufficient permissions for this action", 403);
  }
  return user;
}

export async function requireModerator(): Promise<SafeUser> {
  return requireRoles(["MODERATOR", "ADMIN", "SUPER_ADMIN"]);
}

export async function requireAdmin(): Promise<SafeUser> {
  return requireRoles(["ADMIN", "SUPER_ADMIN"]);
}

export async function requireSuperAdmin(): Promise<SafeUser> {
  return requireRoles(["SUPER_ADMIN"]);
}
