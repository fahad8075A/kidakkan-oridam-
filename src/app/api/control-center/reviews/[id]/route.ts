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

    const status = String(body.status || "");
    if (!["APPROVED", "FLAGGED", "HIDDEN"].includes(status)) {
      return NextResponse.json({ error: "Invalid review status" }, { status: 400 });
    }

    const review = await prisma.review.update({
      where: { id },
      data: { status },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "REVIEW_MODERATED",
      targetType: "REVIEW",
      targetId: id,
      details: `Status set to ${status}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ review });
  } catch (err) {
    return apiError(err, "Unable to moderate review");
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const actor = await requireModerator();
    const { id } = await context.params;

    await prisma.review.delete({ where: { id } });

    await writeAuditLog({
      actorId: actor.id,
      action: "REVIEW_DELETED",
      targetType: "REVIEW",
      targetId: id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Unable to delete review");
  }
}
