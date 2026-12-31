import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { apiError, csrfErrorResponse, isSameOrigin } from "@/lib/security";
import { joinRequestUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await prisma.joinRequest.findUnique({
      where: { id },
      include: {
        property: {
          select: { id: true, title: true, hostId: true },
        },
        applicant: {
          select: { id: true, name: true },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    const body = await req.json();
    const parsed = joinRequestUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status update" }, { status: 400 });
    }

    const nextStatus = parsed.data.status;
    const isHost = existing.property.hostId === user.id;
    const isApplicant = existing.applicantId === user.id;

    if (nextStatus === "WITHDRAWN") {
      if (!isApplicant && user.role !== "ADMIN") {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (nextStatus === "ACCEPTED" || nextStatus === "REJECTED") {
      if (!isHost && user.role !== "ADMIN") {
        return NextResponse.json(
          { error: "Only the host can accept or reject requests." },
          { status: 403 }
        );
      }
    }

    const updated = await prisma.joinRequest.update({
      where: { id },
      data: { status: nextStatus },
    });

    if (nextStatus === "ACCEPTED" || nextStatus === "REJECTED") {
      await prisma.notification.create({
        data: {
          userId: existing.applicantId,
          type: "REQUEST_UPDATED",
          title:
            nextStatus === "ACCEPTED"
              ? "Your join request was accepted!"
              : "Update on your join request",
          body:
            nextStatus === "ACCEPTED"
              ? `The host accepted your request for "${existing.property.title}". Start a chat to coordinate moving in!`
              : `Your request for "${existing.property.title}" was declined.`,
          link:
            nextStatus === "ACCEPTED"
              ? `/rooms/${existing.propertyId}`
              : "/dashboard?tab=requests",
        },
      });
    }

    return NextResponse.json({ request: updated });
  } catch (err) {
    return apiError(err, "Unable to update join request");
  }
}
