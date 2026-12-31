import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAdmin, revokeAllUserSessions } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import {
  apiError,
  csrfErrorResponse,
  getClientIp,
  isSameOrigin,
} from "@/lib/security";
import { USER_ROLES } from "@/lib/brand";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const actor = await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();

    const target = await prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true, isVerified: true, isActive: true, email: true },
    });
    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const data: { isVerified?: boolean; isActive?: boolean; role?: string } = {};

    if (typeof body.isVerified === "boolean") data.isVerified = body.isVerified;

    if (typeof body.isActive === "boolean") {
      if (id === actor.id && !body.isActive) {
        return NextResponse.json(
          { error: "You cannot suspend your own account." },
          { status: 400 }
        );
      }
      if (target.role === "SUPER_ADMIN" && actor.role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "Only a Super Admin can modify another Super Admin." },
          { status: 403 }
        );
      }
      data.isActive = body.isActive;
    }

    if (typeof body.role === "string") {
      if (actor.role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "Only a Super Admin can assign or revoke roles." },
          { status: 403 }
        );
      }
      if (!USER_ROLES.includes(body.role as (typeof USER_ROLES)[number])) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 });
      }
      if (id === actor.id && body.role !== "SUPER_ADMIN") {
        return NextResponse.json(
          { error: "You cannot demote your own Super Admin account." },
          { status: 400 }
        );
      }
      data.role = body.role;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isVerified: true,
        isActive: true,
      },
    });

    if (data.isActive === false) {
      await revokeAllUserSessions(id);
    }

    await writeAuditLog({
      actorId: actor.id,
      action: "USER_UPDATED",
      targetType: "USER",
      targetId: id,
      details: JSON.stringify(data),
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return apiError(err, "Unable to update user");
  }
}
