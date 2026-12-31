import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, requireSuperAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import {
  apiError,
  csrfErrorResponse,
  getClientIp,
  isSameOrigin,
} from "@/lib/security";
import { createAdminAccountSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const actor = await requireSuperAdmin();

    const body = await req.json();
    const parsed = createAdminAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid account data" },
        { status: 400 }
      );
    }

    const { name, email, password, role } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
        isVerified: true,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isVerified: true,
        isActive: true,
        createdAt: true,
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "PRIVILEGED_ACCOUNT_CREATED",
      targetType: "USER",
      targetId: created.id,
      details: `Created ${role} account for ${email}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to create administrator account");
  }
}
