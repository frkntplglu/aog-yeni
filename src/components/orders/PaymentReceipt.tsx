"use client";

import { useState } from "react";
import Link from "next/link";
import { cart } from "@/lib/cart";
import { useTrackingCode } from "@/lib/order-code";
import { statuses, type PublicOrder } from "@/lib/orders/types";

export function PaymentReceipt() {
  const code = useTrackingCode();
  const [order, setOrder] = useState<PublicOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/siparis-takip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Durum sorgulanamadı.");
      setOrder(body.order);
      if (body.order.status === "paid") cart.clear();
    } catch (error) { setError(error instanceof Error ? error.message : "Durum sorgulanamadı."); }
    finally { setBusy(false); }
  }
  return <div className="w-full border border-white/15 bg-ink-2 p-5 md:p-7"><h2 className="font-display text-2xl font-bold text-white">Sipariş takibi</h2>{code ? <><p className="mt-3 text-sm text-mist">Siparişini daha sonra sorgulamak için bu kodu kaydet.</p><code className="mt-3 block break-all text-lg text-volt">{code}</code><div className="mt-5 flex flex-wrap items-center gap-5"><Link href={`/siparis-takip#kod=${code}`} className="text-white underline">Siparişi takip et</Link><button className="text-sm text-mist underline disabled:opacity-50" disabled={busy} onClick={refresh}>{busy ? "Sorgulanıyor…" : "Ödeme durumunu kontrol et"}</button></div>{order && <p aria-live="polite" className="mt-4 text-volt">{statuses[order.status]}{order.status === "pending" ? " — Ödeme sağlayıcısının onayı bekleniyor. Biraz sonra tekrar kontrol edebilirsin." : ""}{order.testMode ? " (Test siparişi)" : ""}</p>}{error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}</> : <p className="mt-3 text-mist">Sipariş kodunla <Link href="/siparis-takip" className="text-white underline">sipariş takip</Link> ekranından durumunu sorgulayabilirsin.</p>}</div>;
}
