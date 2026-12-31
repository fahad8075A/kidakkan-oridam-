import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireModerator } from "@/lib/auth";
import { apiError } from "@/lib/security";

export async function GET() {
  try {
    const actor = await requireModerator();

    const [
      totalUsers,
      totalHosts,
      totalListings,
      activeListings,
      pendingListings,
      openReports,
      openComplaints,
      totalMessages,
      totalReviews,
      users,
      properties,
      reports,
      reviews,
      complaints,
      auditLogs,
      settings,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: { OR: [{ role: "HOST" }, { properties: { some: {} } }] },
      }),
      prisma.property.count({ where: { status: { not: "REMOVED" } } }),
      prisma.property.count({
        where: { status: "ACTIVE", moderationStatus: "APPROVED" },
      }),
      prisma.property.count({ where: { moderationStatus: "PENDING" } }),
      prisma.report.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
      prisma.complaint.count({ where: { status: { in: ["OPEN", "IN_REVIEW"] } } }),
      prisma.message.count(),
      prisma.review.count(),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          city: true,
          isVerified: true,
          isActive: true,
          createdAt: true,
          _count: { select: { properties: true, joinRequests: true } },
        },
      }),
      prisma.property.findMany({
        where: { status: { not: "REMOVED" } },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          host: { select: { id: true, name: true, email: true } },
          _count: { select: { joinRequests: true, reviews: true, reports: true } },
        },
      }),
      prisma.report.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          reporter: { select: { id: true, name: true, email: true } },
          property: { select: { id: true, title: true, city: true } },
          reportedUser: { select: { id: true, name: true, email: true } },
          review: { select: { id: true, comment: true, rating: true } },
        },
      }),
      prisma.review.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          author: { select: { id: true, name: true, email: true } },
          property: { select: { id: true, title: true } },
        },
      }),
      prisma.complaint.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          actor: { select: { id: true, name: true, role: true } },
        },
      }),
      prisma.platformSetting.findMany({ orderBy: { key: "asc" } }),
    ]);

    return NextResponse.json({
      actor: { id: actor.id, name: actor.name, role: actor.role },
      stats: {
        totalUsers,
        totalHosts,
        totalListings,
        activeListings,
        pendingListings,
        openReports,
        openComplaints,
        totalMessages,
        totalReviews,
      },
      users,
      properties,
      reports,
      reviews,
      complaints,
      auditLogs,
      settings,
    });
  } catch (err) {
    return apiError(err, "Unable to load control center data");
  }
}
