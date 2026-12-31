import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import {
  apiError,
  csrfErrorResponse,
  getClientIp,
  isSameOrigin,
} from "@/lib/security";

const ALLOWED_KEYS = new Set([
  "require_listing_approval",
  "allow_new_registrations",
  "maintenance_notice",
]);

export async function PATCH(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const actor = await requireSuperAdmin();
    const body = await req.json();

    const key = String(body.key || "").trim();
    const value = String(body.value ?? "").trim().slice(0, 500);

    if (!ALLOWED_KEYS.has(key)) {
      return NextResponse.json({ error: "Invalid setting key" }, { status: 400 });
    }

    const setting = await prisma.platformSetting.upsert({
      where: { key },
      update: { value, updatedById: actor.id },
      create: { key, value, updatedById: actor.id },
    });

    await writeAuditLog({
      actorId: actor.id,
      action: "SETTING_UPDATED",
      targetType: "SETTING",
      targetId: key,
      details: `Value set to "${value}"`,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ setting });
  } catch (err) {
    return apiError(err, "Unable to update setting");
  }
}
