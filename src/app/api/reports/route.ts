import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  apiError,
  checkRateLimit,
  csrfErrorResponse,
  isSameOrigin,
  rateLimitResponse,
} from "@/lib/security";
import { reportSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`report:${user.id}`, 15, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid report details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    if (d.targetType === "LISTING" && !d.propertyId) {
      return NextResponse.json({ error: "Listing ID is required" }, { status: 400 });
    }
    if (d.targetType === "USER" && !d.reportedUserId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }
    if (d.targetType === "REVIEW" && !d.reviewId) {
      return NextResponse.json({ error: "Review ID is required" }, { status: 400 });
    }

    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        targetType: d.targetType,
        propertyId: d.propertyId || null,
        reportedUserId: d.reportedUserId || null,
        reviewId: d.reviewId || null,
        reason: d.reason,
        details: d.details || null,
        status: "OPEN",
      },
    });

    return NextResponse.json({ report }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to submit report");
  }
}
