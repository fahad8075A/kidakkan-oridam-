import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import {
  apiError,
  checkRateLimit,
  csrfErrorResponse,
  isSameOrigin,
  rateLimitResponse,
  safeJsonArray,
  sanitizeImageUrl,
} from "@/lib/security";
import { propertySchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") || "").trim();
    const city = (sp.get("city") || "").trim();
    const locality = (sp.get("locality") || "").trim();
    const gender = (sp.get("gender") || "").trim();
    const occupantType = (sp.get("occupantType") || "").trim();
    const roomType = (sp.get("roomType") || "").trim();
    const furnishing = (sp.get("furnishing") || "").trim();
    const food = (sp.get("food") || "").trim();
    const amenitiesParam = (sp.get("amenities") || "").trim();
    const featured = sp.get("featured") === "true";
    const mine = sp.get("mine") === "true";
    const minRent = Number(sp.get("minRent") || "0");
    const maxRent = Number(sp.get("maxRent") || "0");
    const sort = sp.get("sort") || "newest";
    const page = Math.max(1, Number(sp.get("page") || "1") || 1);
    const limit = Math.min(48, Math.max(1, Number(sp.get("limit") || "12") || 12));

    const where: Prisma.PropertyWhereInput = {};

    if (mine) {
      const user = await requireUser();
      where.hostId = user.id;
      where.status = { not: "REMOVED" };
    } else {
      where.status = "ACTIVE";
      where.moderationStatus = "APPROVED";
    }

    if (featured) where.isFeatured = true;
    if (city && city !== "All") where.city = { equals: city };
    if (locality) where.locality = { contains: locality };
    if (gender && gender !== "Any") where.genderPreference = gender;
    if (occupantType && occupantType !== "Any") where.occupantType = occupantType;
    if (roomType && roomType !== "Any") where.roomType = roomType;
    if (furnishing && furnishing !== "Any") where.furnishing = furnishing;
    if (food && food !== "Any") where.foodPreference = food;

    if (Number.isFinite(minRent) && minRent > 0) {
      where.monthlyRent = { ...(where.monthlyRent as Prisma.IntFilter), gte: minRent };
    }
    if (Number.isFinite(maxRent) && maxRent > 0) {
      where.monthlyRent = { ...(where.monthlyRent as Prisma.IntFilter), lte: maxRent };
    }

    if (q) {
      where.OR = [
        { title: { contains: q } },
        { city: { contains: q } },
        { locality: { contains: q } },
        { description: { contains: q } },
        { homeType: { contains: q } },
      ];
    }

    const requiredAmenities = amenitiesParam
      ? amenitiesParam.split(",").map((a) => a.trim()).filter(Boolean)
      : [];

    if (requiredAmenities.length > 0) {
      where.AND = requiredAmenities.map((amenity) => ({
        amenities: { contains: amenity },
      }));
    }

    let orderBy: Prisma.PropertyOrderByWithRelationInput = { createdAt: "desc" };
    if (sort === "rent_asc") orderBy = { monthlyRent: "asc" };
    else if (sort === "rent_desc") orderBy = { monthlyRent: "desc" };
    else if (sort === "popular") orderBy = { viewCount: "desc" };
    else if (sort === "available") orderBy = { availableFrom: "asc" };

    const user = await getCurrentUser();

    const [total, rawItems, favs] = await Promise.all([
      prisma.property.count({ where }),
      prisma.property.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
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
          _count: {
            select: { reviews: true, joinRequests: true, favourites: true },
          },
        },
      }),
      user
        ? prisma.favourite.findMany({
            where: { userId: user.id },
            select: { propertyId: true },
          })
        : Promise.resolve([]),
    ]);

    const favSet = new Set(favs.map((f) => f.propertyId));

    const items = rawItems.map((p) => ({
      ...p,
      amenities: safeJsonArray(p.amenities),
      isFavourite: favSet.has(p.id),
    }));

    return NextResponse.json({
      items,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return apiError(err, "Unable to fetch room listings");
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`property_create:${user.id}`, 12, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const body = await req.json();
    const parsed = propertySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid listing details",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const availableDate = new Date(d.availableFrom);
    if (Number.isNaN(availableDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid availability date" },
        { status: 400 }
      );
    }

    const safePhotos = d.photos
      .map((ph, idx) => ({
        url: sanitizeImageUrl(ph.url),
        alt: ph.alt || d.title,
        sortOrder: idx,
        isCover: idx === 0 || Boolean(ph.isCover),
      }))
      .filter((ph) => ph.url.length > 0);

    // Ensure exactly one cover photo when photos exist
    if (safePhotos.length > 0 && !safePhotos.some((p) => p.isCover)) {
      safePhotos[0].isCover = true;
    }

    const created = await prisma.property.create({
      data: {
        hostId: user.id,
        title: d.title,
        description: d.description,
        city: d.city,
        locality: d.locality,
        address: d.address || null,
        addressVisibility: d.addressVisibility,
        homeType: d.homeType,
        roomType: d.roomType,
        totalBedrooms: d.totalBedrooms,
        bathrooms: d.bathrooms,
        currentOccupants: d.currentOccupants,
        roomsAvailable: d.roomsAvailable,
        monthlyRent: d.monthlyRent,
        securityDeposit: d.securityDeposit,
        utilitiesCharges: d.utilitiesCharges || null,
        availableFrom: availableDate,
        genderPreference: d.genderPreference,
        occupantType: d.occupantType,
        preferredRoommate: d.preferredRoommate || null,
        furnishing: d.furnishing,
        foodPreference: d.foodPreference,
        amenities: JSON.stringify(d.amenities),
        houseRules: d.houseRules || null,
        whoLivesHere: d.whoLivesHere || null,
        status: "ACTIVE",
        moderationStatus: "APPROVED",
        photos: {
          create: safePhotos,
        },
      },
      include: {
        photos: { orderBy: { sortOrder: "asc" } },
      },
    });

    return NextResponse.json(
      {
        property: {
          ...created,
          amenities: safeJsonArray(created.amenities),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err, "Unable to create listing");
  }
}
