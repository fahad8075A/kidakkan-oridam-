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
import { joinRequestSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();

    const [sent, received] = await Promise.all([
      prisma.joinRequest.findMany({
        where: { applicantId: user.id },
        orderBy: { createdAt: "desc" },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              city: true,
              locality: true,
              monthlyRent: true,
              host: {
                select: { id: true, name: true, avatarUrl: true, isVerified: true },
              },
              photos: { orderBy: { sortOrder: "asc" }, take: 1 },
            },
          },
        },
      }),
      prisma.joinRequest.findMany({
        where: { property: { hostId: user.id } },
        orderBy: { createdAt: "desc" },
        include: {
          property: {
            select: {
              id: true,
              title: true,
              city: true,
              locality: true,
              monthlyRent: true,
            },
          },
          applicant: {
            select: {
              id: true,
              name: true,
              email: true,
              avatarUrl: true,
              occupation: true,
              city: true,
              bio: true,
              isVerified: true,
            },
          },
        },
      }),
    ]);

    return NextResponse.json({ sent, received });
  } catch (err) {
    return apiError(err, "Unable to load join requests");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`join_request:${user.id}`, 20, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = joinRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid join request" },
        { status: 400 }
      );
    }

    const { propertyId, message, moveInDate } = parsed.data;
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, hostId: true, title: true, status: true },
    });

    if (!property || property.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "This listing is no longer accepting requests." },
        { status: 404 }
      );
    }

    if (property.hostId === user.id) {
      return NextResponse.json(
        { error: "You cannot send a join request to your own listing." },
        { status: 400 }
      );
    }

    const existing = await prisma.joinRequest.findUnique({
      where: {
        propertyId_applicantId: {
          propertyId,
          applicantId: user.id,
        },
      },
    });

    const parsedDate = moveInDate ? new Date(moveInDate) : null;
    const validDate =
      parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;

    if (existing && existing.status === "PENDING") {
      return NextResponse.json(
        { error: "You already have a pending request for this room." },
        { status: 409 }
      );
    }

    const jr = existing
      ? await prisma.joinRequest.update({
          where: { id: existing.id },
          data: { message, moveInDate: validDate, status: "PENDING" },
        })
      : await prisma.joinRequest.create({
          data: {
            propertyId,
            applicantId: user.id,
            message,
            moveInDate: validDate,
            status: "PENDING",
          },
        });

    await prisma.notification.create({
      data: {
        userId: property.hostId,
        type: "REQUEST_RECEIVED",
        title: `New join request from ${user.name}`,
        body: `${user.name} wants to join "${property.title}".`,
        link: "/dashboard?tab=requests",
      },
    });

    return NextResponse.json({ request: jr }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to send join request");
  }
}
