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
import { conversationSchema } from "@/lib/validation";

export async function GET() {
  try {
    const user = await requireUser();

    const rows = await prisma.conversation.findMany({
      where: {
        participants: { some: { userId: user.id } },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        property: {
          select: {
            id: true,
            title: true,
            city: true,
            monthlyRent: true,
            photos: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                isVerified: true,
                occupation: true,
              },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    const items = rows.map((c) => {
      const mePart = c.participants.find((p) => p.userId === user.id);
      const otherPart = c.participants.find((p) => p.userId !== user.id);
      const lastMessage = c.messages[0] || null;
      const unread = Boolean(
        lastMessage &&
          lastMessage.senderId !== user.id &&
          (!mePart?.lastReadAt || lastMessage.createdAt > mePart.lastReadAt)
      );

      return {
        id: c.id,
        updatedAt: c.updatedAt,
        property: c.property,
        otherUser: otherPart?.user || null,
        lastMessage,
        unread,
      };
    });

    return NextResponse.json({ items });
  } catch (err) {
    return apiError(err, "Unable to load conversations");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`convo:${user.id}`, 30, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = conversationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid conversation input" }, { status: 400 });
    }

    const { recipientId, propertyId, initialMessage } = parsed.data;
    if (recipientId === user.id) {
      return NextResponse.json(
        { error: "You cannot start a conversation with yourself." },
        { status: 400 }
      );
    }

    const recipient = await prisma.user.findUnique({
      where: { id: recipientId },
      select: { id: true, name: true, isActive: true },
    });
    if (!recipient || !recipient.isActive) {
      return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
    }

    // Reuse an existing conversation between these two users (optionally same property)
    const existing = await prisma.conversation.findFirst({
      where: {
        propertyId: propertyId || null,
        AND: [
          { participants: { some: { userId: user.id } } },
          { participants: { some: { userId: recipientId } } },
        ],
      },
      select: { id: true },
    });

    let conversationId = existing?.id;
    if (!conversationId) {
      const created = await prisma.conversation.create({
        data: {
          propertyId: propertyId || null,
          participants: {
            create: [
              { userId: user.id, lastReadAt: new Date() },
              { userId: recipientId },
            ],
          },
        },
        select: { id: true },
      });
      conversationId = created.id;
    }

    if (initialMessage && initialMessage.trim().length > 0) {
      await prisma.$transaction([
        prisma.message.create({
          data: {
            conversationId,
            senderId: user.id,
            body: initialMessage.trim(),
          },
        }),
        prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        }),
        prisma.notification.create({
          data: {
            userId: recipientId,
            type: "MESSAGE",
            title: `New message from ${user.name}`,
            body: initialMessage.trim().slice(0, 120),
            link: `/messages?c=${conversationId}`,
          },
        }),
      ]);
    }

    return NextResponse.json({ conversationId }, { status: existing ? 200 : 201 });
  } catch (err) {
    return apiError(err, "Unable to start conversation");
  }
}
