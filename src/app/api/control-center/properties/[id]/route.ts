import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireModerator } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import {
  apiError,
  csrfErrorResponse,
  getClientIp,
  isSameOrigin,
} from "@/lib/security";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const actor = await requireModerator();
    const { id } = await context.params;
    const body = await req.json();

    const data: {
      isFeatured?: boolean;
      status?: string;
      moderationStatus?: string;
    } = {};

    if (typeof body.isFeatured === "boolean") data.isFeatured = body.isFeatured;
    if (
      typeof body.status === "string" &&
      ["ACTIVE", "PAUSED", "FILLED", "REMOVED"].includes(body.status)
    ) {
      data.status = body.status;
    }
    if (
      typeof body.moderationStatus === "string" &&
      ["PENDING", "APPROVED", "REJECTED"].includes(body.moderationStatus)
    ) {
      data.moderationStatus = body.moderationStatus;
    }

    const property = await prisma.property.update({
      where: { id },
      data,
      select: {
        id: true,
        title: true,
        isFeatured: true,
        status: true,
        moderationStatus: true,
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "LISTING_MODERATED",
      targetType: "PROPERTY",
      targetId: id,
      details: JSON.stringify(data),
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ property });
  } catch (err) {
    return apiError(err, "Unable to moderate listing");
  }
}
