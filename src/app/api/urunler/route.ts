import { listProducts } from "@/lib/server/products";
import { noStore } from "@/lib/server/security";

export async function GET(request: Request) {
  void request.url;
  try { return Response.json({ products: await listProducts() }, { headers: noStore }); }
  catch { return Response.json({ error: "Eğitimler şu anda yüklenemiyor. Lütfen tekrar dene." }, { status: 503, headers: noStore }); }
}
