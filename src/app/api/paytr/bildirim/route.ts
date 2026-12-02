import { verifyNotification } from "@/lib/paytr";
import { applyPaymentNotification } from "@/lib/server/orders";

/**
 * PayTR "Bildirim URL" — set this in the PayTR merchant panel:
 *   https://<domain>/api/paytr/bildirim
 * This (not the ok/fail redirect) is the source of truth for whether a payment succeeded.
 * PayTR retries until it receives the plain-text body "OK".
 */
export async function POST(req: Request) {
  let form: FormData;
  try { form = await req.formData(); } catch { return new Response("Invalid request", { status: 400 }); }
  const n = verifyNotification(form);
  if (!n) {
    console.error("[paytr] notification rejected: bad hash");
    return new Response("PAYTR notification failed: bad hash", { status: 400 });
  }

  try {
    await applyPaymentNotification(n);
  } catch {
    // Never acknowledge an unpersisted update; PayTR will retry the notification.
    console.error("[paytr] notification could not be persisted", n.merchantOid);
    return new Response("Notification not saved", { status: 503 });
  }

  return new Response("OK", { headers: { "Content-Type": "text/plain" } });
}
