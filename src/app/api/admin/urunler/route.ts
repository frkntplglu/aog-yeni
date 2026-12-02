import { isAdmin } from "@/lib/server/admin-auth";
import { listProducts, saveProduct } from "@/lib/server/products";
import { validateProduct } from "@/lib/products/types";
import { noStore, sameOrigin } from "@/lib/server/security";

export async function GET() {
  try {
    if (!await isAdmin()) return Response.json({ error: "Yönetici girişi gerekli." }, { status: 401, headers: noStore });
    return Response.json({ products: await listProducts(true) }, { headers: noStore });
  } catch { return Response.json({ error: "Ürünler yüklenemedi." }, { status: 503, headers: noStore }); }
}

async function save(request: Request, existing: boolean) {
  if (!sameOrigin(request)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  try {
    if (!await isAdmin()) return Response.json({ error: "Yönetici girişi gerekli." }, { status: 401, headers: noStore });
    let input;
    try { input = validateProduct(await request.json()); }
    catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Ürün bilgileri geçersiz." }, { status: 400, headers: noStore }); }
    const product = await saveProduct(input, existing);
    if (!product) return Response.json({ error: "Ürün bulunamadı." }, { status: 404, headers: noStore });
    return Response.json({ product }, { status: existing ? 200 : 201, headers: noStore });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "ER_DUP_ENTRY") return Response.json({ error: "Bu ürün bağlantısı zaten kullanılıyor." }, { status: 409, headers: noStore });
    if (code === "ENOENT") return Response.json({ error: "Seçilen görsel bulunamadı." }, { status: 400, headers: noStore });
    return Response.json({ error: "Ürün kaydedilemedi. Lütfen tekrar dene." }, { status: 503, headers: noStore });
  }
}
export async function POST(request: Request) { return save(request, false); }
export async function PUT(request: Request) { return save(request, true); }
