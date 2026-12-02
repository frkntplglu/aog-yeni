import { isAdmin } from "@/lib/server/admin-auth";
import { listAdminOrders } from "@/lib/server/orders";
import { noStore } from "@/lib/server/security";

export async function GET() {
  try {
    if (!await isAdmin()) return Response.json({ error: "Yönetici girişi gerekli." }, { status: 401, headers: noStore });
    return Response.json({ orders: await listAdminOrders() }, { headers: noStore });
  } catch {
    return Response.json({ error: "Siparişler şu anda yüklenemiyor." }, { status: 503, headers: noStore });
  }
}
