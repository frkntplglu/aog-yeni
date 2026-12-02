import { isAdmin } from "@/lib/server/admin-auth";
import { reorderProducts } from "@/lib/server/products";
import { noStore, sameOrigin } from "@/lib/server/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  try {
    if (!await isAdmin()) return Response.json({ error: "Yönetici girişi gerekli." }, { status: 401, headers: noStore });
    const body = await request.json().catch(() => null);
    const slugs: unknown = body?.slugs;
    if (!Array.isArray(slugs) || slugs.length > 10000 || slugs.some(slug => typeof slug !== "string" || !/^[a-z0-9-]{1,120}$/.test(slug)) || new Set(slugs).size !== slugs.length) return Response.json({ error: "Ürün sıralaması geçersiz." }, { status: 400, headers: noStore });
    if (!await reorderProducts(slugs)) return Response.json({ error: "Ürün listesi değişti. Sayfayı yenileyip tekrar dene." }, { status: 409, headers: noStore });
    return Response.json({ ok: true }, { headers: noStore });
  } catch { return Response.json({ error: "Sıralama kaydedilemedi. Lütfen tekrar dene." }, { status: 503, headers: noStore }); }
}
