import { prisma } from "./db";

export async function writeAuditLog(params: {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
}): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId || null,
        details: params.details ? params.details.slice(0, 1000) : null,
        ipAddress: params.ipAddress || null,
      },
    });
  } catch (err) {
    console.error("[AuditLog write failed]", err);
  }
}
