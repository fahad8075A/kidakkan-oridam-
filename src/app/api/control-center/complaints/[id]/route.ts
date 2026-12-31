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
    if (!["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid complaint status" },
        { status: 400 }
      );
    }

    const complaint = await prisma.complaint.update({
      where: { id },
      data: {
        status,
        response:
          typeof body.response === "string"
            ? body.response.trim().slice(0, 1000)
            : undefined,
        handledById: actor.id,
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "COMPLAINT_UPDATED",
      targetType: "COMPLAINT",
      targetId: id,
      details: `Status set to ${status}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ complaint });
  } catch (err) {
    return apiError(err, "Unable to update complaint");
  }
}
