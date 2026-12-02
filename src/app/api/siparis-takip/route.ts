import { findPublicOrder } from "@/lib/server/orders";
import { allowRequest, noStore, sameOrigin } from "@/lib/server/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  try {
    if (!await allowRequest(request, "order-tracking", 30, 300)) return Response.json({ error: "Çok fazla sorgu yapıldı. Birkaç dakika sonra tekrar dene." }, { status: 429, headers: noStore });
    const body = await request.json().catch(() => null);
    const code = typeof body?.code === "string" ? body.code.trim().replace(/^#/, "").toUpperCase() : "";
    const order = /^AOG-[A-F0-9]{32}$/.test(code) ? await findPublicOrder(code) : null;
    if (!order) return Response.json({ error: "Bu kodla bir sipariş bulunamadı. Sipariş kodunu kontrol edip tekrar dene." }, { status: 404, headers: noStore });
    return Response.json({ order }, { headers: noStore });
  } catch {
    console.error("[orders] tracking storage unavailable");
    return Response.json({ error: "Sipariş şu anda sorgulanamıyor. Lütfen daha sonra tekrar dene." }, { status: 503, headers: noStore });
  }
}
