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
import { messageSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const participant = await prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId: id, userId: user.id },
      },
    });

    if (!participant) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [messages] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId: id },
        orderBy: { createdAt: "asc" },
        include: {
          sender: {
            select: { id: true, name: true, avatarUrl: true },
          },
        },
      }),
      prisma.conversationParticipant.update({
        where: { id: participant.id },
        data: { lastReadAt: new Date() },
      }),
    ]);

    return NextResponse.json({ messages });
  } catch (err) {
    return apiError(err, "Unable to load messages");
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();
    const { id } = await context.params;

    const rl = checkRateLimit(`msg:${user.id}`, 60, 5 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const participants = await prisma.conversationParticipant.findMany({
      where: { conversationId: id },
      select: { id: true, userId: true },
    });

    const me = participants.find((p) => p.userId === user.id);
    if (!me) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = messageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid message" },
        { status: 400 }
      );
    }

    const other = participants.find((p) => p.userId !== user.id);

    const message = await prisma.message.create({
      data: {
        conversationId: id,
        senderId: user.id,
        body: parsed.data.body,
      },
      include: {
        sender: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    await Promise.all([
      prisma.conversation.update({
        where: { id },
        data: { updatedAt: new Date() },
      }),
      prisma.conversationParticipant.update({
        where: { id: me.id },
        data: { lastReadAt: new Date() },
      }),
      other
        ? prisma.notification.create({
            data: {
              userId: other.userId,
              type: "MESSAGE",
              title: `Message from ${user.name}`,
              body: parsed.data.body.slice(0, 120),
              link: `/messages?c=${id}`,
            },
          })
        : Promise.resolve(),
    ]);

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to send message");
  }
}
