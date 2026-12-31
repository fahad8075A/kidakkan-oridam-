import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { apiError, csrfErrorResponse, isSameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    await destroySession();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err, "Unable to sign out");
  }
}
