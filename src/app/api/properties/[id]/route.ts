import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import {
  apiError,
  csrfErrorResponse,
  isSameOrigin,
  safeJsonArray,
  sanitizeImageUrl,
} from "@/lib/security";
import { propertySchema, propertyStatusSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();

    const property = await prisma.property.findUnique({
      where: { id },
      include: {
        photos: { orderBy: { sortOrder: "asc" } },
        host: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            bio: true,
            occupation: true,
            city: true,
            isVerified: true,
            createdAt: true,
          },
        },
        reviews: {
          where: { status: "APPROVED" },
          orderBy: { createdAt: "desc" },
          include: {
            author: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
                isVerified: true,
              },
            },
          },
        },
      },
    });

    if (!property || property.status === "REMOVED") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Increment view count asynchronously without blocking response
    prisma.property
      .update({
        where: { id: property.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {});

    let isFavourite = false;
    let myRequest: { id: string; status: string; createdAt: Date } | null = null;

    if (user) {
      const [fav, jr] = await Promise.all([
        prisma.favourite.findUnique({
          where: {
            userId_propertyId: {
              userId: user.id,
              propertyId: property.id,
            },
          },
        }),
        prisma.joinRequest.findUnique({
          where: {
            propertyId_applicantId: {
              propertyId: property.id,
              applicantId: user.id,
            },
          },
          select: { id: true, status: true, createdAt: true },
        }),
      ]);
      isFavourite = Boolean(fav);
      myRequest = jr;
    }

    const avgRating =
      property.reviews.length > 0
        ? property.reviews.reduce((sum, r) => sum + r.rating, 0) /
          property.reviews.length
        : null;

    // Mask exact street address from non-owners until accepted
    const isOwnerOrMod =
      user &&
      (user.id === property.hostId ||
        ["MODERATOR", "ADMIN", "SUPER_ADMIN"].includes(user.role));
    const canSeeExactAddress =
      isOwnerOrMod ||
      property.addressVisibility === "PUBLIC" ||
      (property.addressVisibility === "AFTER_ACCEPTED" &&
        myRequest?.status === "ACCEPTED");

    return NextResponse.json({
      property: {
        ...property,
        address: canSeeExactAddress ? property.address : null,
        amenities: safeJsonArray(property.amenities),
        isFavourite,
        myRequest,
        avgRating,
      },
    });
  } catch (err) {
    return apiError(err, "Unable to load listing");
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing || existing.status === "REMOVED") {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (
      existing.hostId !== user.id &&
      !["ADMIN", "SUPER_ADMIN"].includes(user.role)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();

    // Support quick status-only update
    if (Object.keys(body).length === 1 && "status" in body) {
      const parsedStatus = propertyStatusSchema.safeParse(body);
      if (!parsedStatus.success) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      const updated = await prisma.property.update({
        where: { id },
        data: { status: parsedStatus.data.status },
      });
      return NextResponse.json({
        property: {
          ...updated,
          amenities: safeJsonArray(updated.amenities),
        },
      });
    }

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
        isCover: idx === 0,
      }))
      .filter((ph) => ph.url.length > 0);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.propertyPhoto.deleteMany({ where: { propertyId: id } });
      return tx.property.update({
        where: { id },
        data: {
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
          photos: {
            create: safePhotos,
          },
        },
        include: {
          photos: { orderBy: { sortOrder: "asc" } },
        },
      });
    });

    return NextResponse.json({
      property: {
        ...updated,
        amenities: safeJsonArray(updated.amenities),
      },
    });
  } catch (err) {
    return apiError(err, "Unable to update listing");
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();
    const { id } = await context.params;

    const existing = await prisma.property.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    if (
      existing.hostId !== user.id &&
      !["ADMIN", "SUPER_ADMIN"].includes(user.role)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.property.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Unable to delete listing");
  }
}
