import { prisma } from "@/lib/db";
import { safeJsonArray } from "@/lib/security";
import { HomeClient } from "@/components/HomeClient";
import type { PropertyDTO, RoommateProfileDTO } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let featuredRooms: PropertyDTO[] = [];
  let roommates: RoommateProfileDTO[] = [];

  try {
    const [rawRooms, rawRoommates] = await Promise.all([
      prisma.property.findMany({
        where: { status: "ACTIVE" },
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        take: 6,
        include: {
          photos: { orderBy: { sortOrder: "asc" } },
          host: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              isVerified: true,
              occupation: true,
            },
          },
        },
      }),
      prisma.roommateProfile.findMany({
        where: { isActive: true },
        orderBy: { updatedAt: "desc" },
        take: 6,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              occupation: true,
              gender: true,
              isVerified: true,
            },
          },
        },
      }),
    ]);

    featuredRooms = rawRooms.map((p) => ({
      ...p,
      availableFrom: p.availableFrom.toISOString(),
      createdAt: p.createdAt.toISOString(),
      amenities: safeJsonArray(p.amenities),
      isFavourite: false,
    }));

    roommates = rawRoommates.map((rm) => ({
      ...rm,
      moveInDate: rm.moveInDate ? rm.moveInDate.toISOString() : null,
      habits: safeJsonArray(rm.habits),
    }));
  } catch {
    // Graceful empty fallback if DB has not been pushed yet
  }

  return <HomeClient featuredRooms={featuredRooms} roommates={roommates} />;
}
