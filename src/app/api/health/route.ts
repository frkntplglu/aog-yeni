import { db } from "@/lib/server/db";
import { noStore } from "@/lib/server/security";

export async function GET(request: Request) {
  // Request access keeps this health probe out of static prerendering.
  void request.url;
  try {
    await db().query("SELECT 1 FROM schema_migrations LIMIT 1");
    return Response.json({ ok: true }, { headers: noStore });
  } catch { return Response.json({ ok: false }, { status: 503, headers: noStore }); }
}
