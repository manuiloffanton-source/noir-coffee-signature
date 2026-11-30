import fs from "node:fs";
import { NextResponse } from "next/server";
import { resolveSafeUploadPath } from "@/lib/media/storage";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length !== 2) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const [variant, filename] = segments;
  const resolved = resolveSafeUploadPath(variant, filename);
  if (!resolved) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const buffer = fs.readFileSync(resolved);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
