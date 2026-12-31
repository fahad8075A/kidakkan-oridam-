import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  apiError,
  csrfErrorResponse,
  isSameOrigin,
  safeJsonArray,
} from "@/lib/security";
import { roommateProfileSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const city = (sp.get("city") || "").trim();
    const occupationType = (sp.get("occupationType") || "").trim();
    const genderPreference = (sp.get("gender") || "").trim();
    const foodPreference = (sp.get("food") || "").trim();
    const q = (sp.get("q") || "").trim();

    const where: Prisma.RoommateProfileWhereInput = { isActive: true };
    if (city && city !== "All") where.city = { equals: city };
    if (occupationType && occupationType !== "Any")
      where.occupationType = occupationType;
    if (genderPreference && genderPreference !== "Any")
      where.genderPreference = genderPreference;
    if (foodPreference && foodPreference !== "Any")
      where.foodPreference = foodPreference;

    if (q) {
      where.OR = [
        { headline: { contains: q } },
        { bio: { contains: q } },
        { city: { contains: q } },
        { localities: { contains: q } },
        { user: { name: { contains: q } } },
      ];
    }

    const profiles = await prisma.roommateProfile.findMany({
      where,
      orderBy: { updatedAt: "desc" },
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
    });

    return NextResponse.json({
      items: profiles.map((p) => ({
        ...p,
        habits: safeJsonArray(p.habits),
      })),
    });
  } catch (err) {
    return apiError(err, "Unable to fetch roommate profiles");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const body = await req.json();
    const parsed = roommateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile details" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const moveIn = d.moveInDate ? new Date(d.moveInDate) : null;
    const validMoveIn =
      moveIn && !Number.isNaN(moveIn.getTime()) ? moveIn : null;

    const profile = await prisma.roommateProfile.upsert({
      where: { userId: user.id },
      update: {
        headline: d.headline,
        bio: d.bio,
        city: d.city,
        localities: d.localities || null,
        budgetMin: d.budgetMin,
        budgetMax: Math.max(d.budgetMin, d.budgetMax),
        moveInDate: validMoveIn,
        roomPreference: d.roomPreference,
        genderPreference: d.genderPreference,
        foodPreference: d.foodPreference,
        occupationType: d.occupationType,
        habits: JSON.stringify(d.habits),
        isActive: d.isActive,
      },
      create: {
        userId: user.id,
        headline: d.headline,
        bio: d.bio,
        city: d.city,
        localities: d.localities || null,
        budgetMin: d.budgetMin,
        budgetMax: Math.max(d.budgetMin, d.budgetMax),
        moveInDate: validMoveIn,
        roomPreference: d.roomPreference,
        genderPreference: d.genderPreference,
        foodPreference: d.foodPreference,
        occupationType: d.occupationType,
        habits: JSON.stringify(d.habits),
        isActive: d.isActive,
      },
    });

    return NextResponse.json({
      profile: {
        ...profile,
        habits: safeJsonArray(profile.habits),
      },
    });
  } catch (err) {
    return apiError(err, "Unable to save roommate profile");
  }
}
