import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import {
  apiError,
  csrfErrorResponse,
  isSameOrigin,
  sanitizeImageUrl,
} from "@/lib/security";
import { profileUpdateSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null, unreadNotifications: 0, unreadMessages: 0 });
    }

    const [unreadNotifications, participations] = await Promise.all([
      prisma.notification.count({
        where: { userId: user.id, isRead: false },
      }),
      prisma.conversationParticipant.findMany({
        where: { userId: user.id },
        include: {
          conversation: {
            include: {
              messages: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: { createdAt: true, senderId: true },
              },
            },
          },
        },
      }),
    ]);

    let unreadMessages = 0;
    for (const p of participations) {
      const last = p.conversation.messages[0];
      if (
        last &&
        last.senderId !== user.id &&
        (!p.lastReadAt || last.createdAt > p.lastReadAt)
      ) {
        unreadMessages += 1;
      }
    }

    return NextResponse.json({ user, unreadNotifications, unreadMessages });
  } catch (err) {
    return apiError(err, "Unable to load profile");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const body = await req.json();
    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile data" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: data.name ?? user.name,
        phone: data.phone === "" ? null : data.phone ?? user.phone,
        city: data.city === "" ? null : data.city ?? user.city,
        occupation:
          data.occupation === "" ? null : data.occupation ?? user.occupation,
        bio: data.bio === "" ? null : data.bio ?? user.bio,
        gender: data.gender === "" ? null : data.gender ?? user.gender,
        foodPreference:
          data.foodPreference === ""
            ? null
            : data.foodPreference ?? user.foodPreference,
        avatarUrl:
          data.avatarUrl !== undefined
            ? sanitizeImageUrl(data.avatarUrl) || null
            : user.avatarUrl,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        avatarUrl: true,
        bio: true,
        occupation: true,
        city: true,
        gender: true,
        foodPreference: true,
        isVerified: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return apiError(err, "Unable to update profile");
  }
}
