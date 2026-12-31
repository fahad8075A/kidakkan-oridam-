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
    if (!["OPEN", "IN_REVIEW", "RESOLVED", "DISMISSED"].includes(status)) {
      return NextResponse.json({ error: "Invalid report status" }, { status: 400 });
    }

    const report = await prisma.report.update({
      where: { id },
      data: {
        status,
        resolutionNote:
          typeof body.resolutionNote === "string"
            ? body.resolutionNote.trim().slice(0, 500)
            : undefined,
        resolvedById: ["RESOLVED", "DISMISSED"].includes(status)
          ? actor.id
          : null,
      },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "REPORT_UPDATED",
      targetType: "REPORT",
      targetId: id,
      details: `Status set to ${status}`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ report });
  } catch (err) {
    return apiError(err, "Unable to update report");
  }
}
