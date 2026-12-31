import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  apiError,
  csrfErrorResponse,
  isSameOrigin,
  safeJsonArray,
} from "@/lib/security";

export async function GET() {
  try {
    const user = await requireUser();
    const favs = await prisma.favourite.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        property: {
          include: {
            photos: { orderBy: { sortOrder: "asc" } },
            host: {
              select: { id: true, name: true, isVerified: true },
            },
          },
        },
      },
    });

    const items = favs
      .filter((f) => f.property.status !== "REMOVED")
      .map((f) => ({
        ...f.property,
        amenities: safeJsonArray(f.property.amenities),
        isFavourite: true,
        favouritedAt: f.createdAt,
      }));

    return NextResponse.json({ items });
  } catch (err) {
    return apiError(err, "Unable to load saved rooms");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();
    const body = await req.json();
    const propertyId = typeof body?.propertyId === "string" ? body.propertyId : "";

    if (!propertyId) {
      return NextResponse.json({ error: "propertyId required" }, { status: 400 });
    }

    const exists = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true },
    });
    if (!exists) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const existingFav = await prisma.favourite.findUnique({
      where: {
        userId_propertyId: { userId: user.id, propertyId },
      },
    });

    if (existingFav) {
      await prisma.favourite.delete({ where: { id: existingFav.id } });
      return NextResponse.json({ isFavourite: false });
    }

    await prisma.favourite.create({
      data: { userId: user.id, propertyId },
    });
    return NextResponse.json({ isFavourite: true }, { status: 201 });
  } catch (err) {
    return apiError(err, "Unable to update saved room");
  }
}
