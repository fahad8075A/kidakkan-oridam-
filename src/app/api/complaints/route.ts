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
import { complaintSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();
    const items = await prisma.complaint.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ items });
  } catch (err) {
    return apiError(err, "Unable to load complaints");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`complaint:${user.id}`, 10, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = complaintSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid complaint details" },
        { status: 400 }
      );
    }

    const complaint = await prisma.complaint.create({
      data: {
        userId: user.id,
        category: parsed.data.category,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: "OPEN",
      },
    });

    return NextResponse.json({ complaint }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to submit complaint");
  }
}
