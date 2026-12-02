import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { isAdmin } from "@/lib/server/admin-auth";
import { productImageDirectory } from "@/lib/server/product-images";
import { allowRequest, noStore, sameOrigin } from "@/lib/server/security";

const maxBytes = 8 * 1024 * 1024;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  try {
    if (!await isAdmin()) return Response.json({ error: "Yönetici girişi gerekli." }, { status: 401, headers: noStore });
    if (!await allowRequest(request, "product-image-upload", 30, 300)) return Response.json({ error: "Çok fazla yükleme denemesi. Birkaç dakika sonra tekrar dene." }, { status: 429, headers: noStore });
    if (Number(request.headers.get("content-length")) > maxBytes + 64 * 1024) return Response.json({ error: "Görsel en fazla 8 MB olabilir." }, { status: 413, headers: noStore });
    let form: FormData;
    try { form = await request.formData(); } catch { return Response.json({ error: "Dosya okunamadı." }, { status: 400, headers: noStore }); }
    const file = form.get("image");
    if (!(file instanceof File) || file.size === 0) return Response.json({ error: "Bir ürün fotoğrafı seç." }, { status: 400, headers: noStore });
    if (file.size > maxBytes) return Response.json({ error: "Görsel en fazla 8 MB olabilir." }, { status: 413, headers: noStore });
    const bytes = Buffer.from(await file.arrayBuffer());
    let encoded: Buffer;
    try {
      const metadata = await sharp(bytes, { limitInputPixels: 40000000 }).metadata();
      if (!metadata.format || !["jpeg", "png", "webp", "avif", "heif"].includes(metadata.format) || (metadata.pages ?? 1) > 1) throw new Error("Unsupported image");
      encoded = await sharp(bytes, { limitInputPixels: 40000000 }).autoOrient().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    } catch { return Response.json({ error: "Geçerli bir JPG, PNG, WebP veya AVIF fotoğrafı yükle." }, { status: 400, headers: noStore }); }
    const filename = `${randomBytes(16).toString("hex")}.webp`;
    const directory = productImageDirectory();
    await mkdir(directory, { recursive: true });
    await writeFile(path.join(/* turbopackIgnore: true */ directory, filename), encoded, { flag: "wx", mode: 0o644 });
    return Response.json({ image: `/api/urun-gorselleri/${filename}` }, { status: 201, headers: noStore });
  } catch {
    return Response.json({ error: "Görsel yüklenemedi. Lütfen tekrar dene." }, { status: 503, headers: noStore });
  }
}
