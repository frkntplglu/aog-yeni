import { productsForCheckout } from "@/lib/server/products";
import { getIframeToken, isConfigured, isTestMode } from "@/lib/paytr";
import { createOrder, markTokenFailure } from "@/lib/server/orders";
import { allowRequest, noStore, sameOrigin } from "@/lib/server/security";

type Body = {
  slugs?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  address?: unknown;
  expectedTotalKurus?: unknown;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip") || process.env.PAYTR_FALLBACK_IP || "127.0.0.1";
}

/** Starts a PayTR payment: validates the cart against the catalog and returns an iframe token. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  if (!isConfigured()) {
    return Response.json(
      { error: "Online ödeme henüz aktif değil. Lütfen WhatsApp üzerinden iletişime geç." },
      { status: 503 },
    );
  }

  let body: Body;
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid body");
    body = parsed as Body;
  } catch {
    return Response.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const slugs = Array.isArray(body.slugs)
    ? [...new Set(body.slugs.filter((s): s is string => typeof s === "string"))]
    : [];
  if (slugs.length === 0 || slugs.length > 40 || slugs.some(slug => slug.length > 120)) return Response.json({ error: "Sepetin boş ya da geçersiz ürün içeriyor." }, { status: 400, headers: noStore });
  let items;
  try { items = await productsForCheckout(slugs); } catch { return Response.json({ error: "Eğitimler şu anda yüklenemiyor." }, { status: 503, headers: noStore }); }
  if (items.length === 0 || items.length !== slugs.length) {
    return Response.json({ error: "Sepetin boş ya da geçersiz ürün içeriyor." }, { status: 400 });
  }
  const currentTotal = items.reduce((total, item) => total + Math.round(item.price * 100), 0);
  if (body.expectedTotalKurus !== currentTotal) return Response.json({ error: "Sepet fiyatları değişti. Güncel fiyatları kontrol edip tekrar dene." }, { status: 409, headers: noStore });

  const name = str(body.name, 60);
  const email = str(body.email, 100);
  const phone = str(body.phone, 20);
  const address = str(body.address, 400);
  if (
    name.length < 3 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    phone.replace(/\D/g, "").length < 10 ||
    address.length < 10
  ) {
    return Response.json({ error: "Lütfen bilgilerini kontrol et." }, { status: 400 });
  }

  try {
    if (!await allowRequest(req, "checkout", 10, 300)) return Response.json({ error: "Çok fazla ödeme denemesi. Birkaç dakika sonra tekrar dene." }, { status: 429, headers: noStore });
    const origin = new URL(process.env.SITE_URL ?? new URL(req.url).origin).origin;
    const { merchantOid, trackingCode, amountKurus } = await createOrder({ name, email, phone, address, testMode: isTestMode(),
      items: items.map(item => ({ slug: item.slug, title: item.title, duration: item.duration, unitPriceKurus: Math.round(item.price * 100), quantity: 1 })),
    });

    const result = await getIframeToken({
      merchantOid,
      userIp: clientIp(req),
      email,
      amount: amountKurus / 100,
      basket: items.map((p) => ({ name: p.title, price: p.price, quantity: 1 })),
      userName: name,
      userAddress: address,
      userPhone: phone,
      okUrl: `${origin}/odeme/basarili#kod=${trackingCode}`,
      failUrl: `${origin}/odeme/basarisiz#kod=${trackingCode}`,
    });

    if (!result.ok) {
      console.error("[paytr] token error", merchantOid, result.reason);
      await markTokenFailure(merchantOid);
      return Response.json(
        { error: "Ödeme başlatılamadı. Lütfen tekrar dene ya da WhatsApp'tan yaz.", trackingCode },
        { status: 502, headers: noStore },
      );
    }
    return Response.json({ token: result.token, trackingCode }, { headers: noStore });
  } catch {
    console.error("[orders] checkout storage unavailable");
    return Response.json({ error: "Sipariş şu anda oluşturulamıyor. Lütfen daha sonra tekrar dene." }, { status: 503, headers: noStore });
  }
}
