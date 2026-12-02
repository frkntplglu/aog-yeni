import { readFile } from "node:fs/promises";
import path from "node:path";
import { productImageDirectory, uploadedImageName } from "@/lib/server/product-images";

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  if (!uploadedImageName.test(filename)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(path.join(/* turbopackIgnore: true */ productImageDirectory(), filename));
    return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, immutable" } });
  } catch { return new Response("Not found", { status: 404 }); }
}
