import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const EXT_CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

interface RouteContext {
  params: Promise<{ filename: string }>;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { filename } = await context.params;

    if (
      !filename ||
      !SAFE_FILENAME_REGEX.test(filename) ||
      filename.includes("..") ||
      path.basename(filename) !== filename
    ) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentType = EXT_CONTENT_TYPES[ext];
    if (!contentType) {
      return NextResponse.json({ error: "Unsupported file" }, { status: 404 });
    }

    const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
    const targetPath = path.resolve(uploadsRoot, filename);

    if (!targetPath.startsWith(uploadsRoot + path.sep)) {
      return NextResponse.json({ error: "Invalid path" }, { status: 400 });
    }

    const fileBuffer = await fs.readFile(targetPath);

    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(fileBuffer.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err?.code === "ENOENT") {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Failed to read image" },
      { status: 500 }
    );
  }
}
