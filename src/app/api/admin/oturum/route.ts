import { cookies } from "next/headers";
import { adminCookie, cookieOptions, createAdminSession, deleteAdminSession, verifyAdminCredentials } from "@/lib/server/admin-auth";
import { allowRequest, noStore, sameOrigin } from "@/lib/server/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  try {
    if (!await allowRequest(request, "admin-login", 5, 900)) return Response.json({ error: "Çok fazla giriş denemesi. 15 dakika sonra tekrar dene." }, { status: 429, headers: noStore });
    const body = await request.json().catch(() => null);
    const admin = body && typeof body.email === "string" && typeof body.password === "string" ? await verifyAdminCredentials(body.email, body.password) : null;
    if (!admin) {
      return Response.json({ error: "E-posta veya şifre hatalı." }, { status: 401, headers: noStore });
    }
    const token = await createAdminSession(admin);
    (await cookies()).set(adminCookie, token, cookieOptions());
    return Response.json({ ok: true }, { headers: noStore });
  } catch {
    console.error("[admin] login storage unavailable");
    return Response.json({ error: "Giriş şu anda yapılamıyor. Lütfen tekrar dene." }, { status: 503, headers: noStore });
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Geçersiz istek kaynağı." }, { status: 403, headers: noStore });
  try {
    await deleteAdminSession();
    (await cookies()).set(adminCookie, "", { ...cookieOptions(), maxAge: 0 });
    return Response.json({ ok: true }, { headers: noStore });
  } catch {
    return Response.json({ error: "Oturum kapatılamadı. Lütfen tekrar dene." }, { status: 503, headers: noStore });
  }
}
