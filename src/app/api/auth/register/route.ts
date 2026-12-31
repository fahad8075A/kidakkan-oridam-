import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import {
  apiError,
  checkRateLimit,
  csrfErrorResponse,
  getClientIp,
  isSameOrigin,
  rateLimitResponse,
} from "@/lib/security";
import { registerSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();

    const ip = getClientIp(req);
    const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid input",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, password, phone, city, occupation, accountType } =
      parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const safeRole = accountType === "HOST" ? "HOST" : "USER";
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        phone: phone || null,
        city: city || null,
        occupation: occupation || null,
        role: safeRole,
      },
      select: {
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
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "SYSTEM",
        title: "Welcome to KIDAKKAN ORIDAM!",
        body: "Your account is ready. Save your favourite rooms or post your spare bedroom anytime.",
        link: "/dashboard?tab=profile",
      },
    });

    await createSession(user.id, req.headers.get("user-agent"));

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to create account");
  }
}
