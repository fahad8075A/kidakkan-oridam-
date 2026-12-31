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
import { reviewSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`review:${user.id}`, 10, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const { propertyId, rating, comment } = parsed.data;
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, hostId: true, title: true },
    });
    if (!property) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    if (property.hostId === user.id) {
      return NextResponse.json(
        { error: "You cannot review your own listing." },
        { status: 400 }
      );
    }

    const review = await prisma.review.upsert({
      where: {
        propertyId_authorId: { propertyId, authorId: user.id },
      },
      update: { rating, comment },
      create: { propertyId, authorId: user.id, rating, comment },
      include: {
        author: {
          select: { id: true, name: true, avatarUrl: true, isVerified: true },
        },
      },
    });

    await prisma.notification.create({
      data: {
        userId: property.hostId,
        type: "REVIEW",
        title: `New review on "${property.title}"`,
        body: `${user.name} rated your listing ${rating}/5.`,
        link: `/rooms/${property.id}`,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to submit review");
  }
}
