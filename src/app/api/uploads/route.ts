import crypto from "crypto";
import path from "path";
import { mkdir, writeFile } from "fs/promises";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import {
  apiError,
  checkRateLimit,
  csrfErrorResponse,
  detectImageMime,
  isSameOrigin,
  rateLimitResponse,
} from "@/lib/security";

const MAX_MB = Math.min(10, Math.max(1, Number(process.env.MAX_UPLOAD_MB || "5")));
const MAX_BYTES = MAX_MB * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return csrfErrorResponse();
    const user = await requireUser();

    const rl = checkRateLimit(`upload:${user.id}`, 30, 10 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.resetAt);

    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "No image file provided." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: `Image must be smaller than ${MAX_MB} MB.` },
        { status: 400 }
      );
    }

    if (file.type && !ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, and WEBP images are allowed." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Verify true file format using magic bytes
    const detected = detectImageMime(buffer);
    if (!detected) {
      return NextResponse.json(
        { error: "File contents are not a valid JPG, PNG, or WEBP image." },
        { status: 400 }
      );
    }

    const filename = `${crypto.randomUUID()}.${detected.ext}`;

    // Use Vercel Blob in production / when BLOB_READ_WRITE_TOKEN is configured
    if (process.env.BLOB_READ_WRITE_TOKEN) {
      const blob = await put(`rooms/${filename}`, buffer, {
        access: "public",
        contentType: detected.mime,
      });
      return NextResponse.json(
        {
          url: blob.url,
          mime: detected.mime,
          size: file.size,
        },
        { status: 201 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, filename), buffer);

    return NextResponse.json(
      {
        url: `/uploads/${filename}`,
        mime: detected.mime,
        size: file.size,
      },
      { status: 201 }
    );
  } catch (err) {
    return apiError(err, "Image upload failed");
  }
}
