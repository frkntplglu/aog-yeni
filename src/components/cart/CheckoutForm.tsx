"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Lock, ShoppingBag } from "lucide-react";
import { field, label, clearErrorOnInput } from "@/components/ui/formStyles";
import { contact, formatPrice } from "@/data/site";
import { useCart, useHydrated } from "@/lib/cart";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { MagneticButton } from "@/components/ui/MagneticButton";

type Field = "name" | "email" | "phone" | "address";
type Errors = Partial<Record<Field, string>>;

declare global {
  interface Window {
    iFrameResize?: (opts: object, selector: string) => void;
  }
}


export function CheckoutForm() {
  const hydrated = useHydrated();
  const { items, slugs, total, count, loading: catalogLoading, error: catalogError, reload, unavailableSlugs } = useCart();
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);

  if (!hydrated || (catalogLoading && !token)) return <div className="min-h-[40vh] text-mist" aria-busy>Güncel fiyatlar yükleniyor…</div>;
  if (catalogError && !token) return <div role="alert"><p className="text-red-300">{catalogError}</p><button className="mt-4 text-volt underline" onClick={reload}>Tekrar dene</button></div>;
  if (unavailableSlugs.length && !token) return <div className="space-y-5"><p className="text-red-200">Sepetindeki bazı eğitimler artık satışta değil. Devam etmek için sepetini düzenle.</p><Link href="/sepet" className="text-volt underline">Sepeti düzenle</Link></div>;

  if (count === 0 && !token) {
    return (
      <div className="flex flex-col items-start gap-6 py-10">
        <ShoppingBag className="size-14 text-white/30" />
        <p className="font-display text-4xl font-black italic text-white">Sepetin boş.</p>
        <MagneticButton href="/egitimler">Programları Gör</MagneticButton>
      </div>
    );
  }

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const v = (k: Field) => String(data.get(k) ?? "").trim();
    const values = { name: v("name"), email: v("email"), phone: v("phone"), address: v("address") };

    const next: Errors = {};
    if (values.name.length < 3) next.name = "Adını ve soyadını yaz.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) next.email = "Geçerli bir e-posta gir.";
    if (values.phone.replace(/\D/g, "").length < 10) next.phone = "Geçerli bir telefon numarası gir.";
    if (values.address.length < 10) next.address = "Fatura adresini yaz.";
    setErrors(next);
    setServerError(null);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/odeme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slugs, ...values, expectedTotalKurus: items.reduce((sum, item) => sum + Math.round(item.price * 100), 0) }),
      });
      const json = (await res.json()) as { token?: string; error?: string; trackingCode?: string };
      if (json.trackingCode) {
        setTrackingCode(json.trackingCode);
        try { sessionStorage.setItem("aog:last-order", json.trackingCode); } catch { /* The visible code works when storage is disabled. */ }
      }
      if (res.status === 409) reload();
      if (!res.ok || !json.token) throw new Error(json.error ?? "Ödeme başlatılamadı.");
      setToken(json.token);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setServerError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (token) {
    return (
      <div className="mx-auto max-w-3xl">
        {trackingCode && <div className="mb-6 border border-volt/30 bg-volt/5 p-5"><p className="text-sm text-mist">Sipariş takip kodun — lütfen kaydet.</p><code className="mt-2 block break-all text-lg text-volt">{trackingCode}</code><Link href={`/siparis-takip#kod=${trackingCode}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-white underline">Siparişini takip et</Link></div>}
        <p className="mb-6 flex items-center gap-2 text-mist">
          <Lock className="size-4 text-volt" /> Kart bilgilerin doğrudan PayTR&apos;ın güvenli ödeme
          sayfasında işlenir; sitemizde saklanmaz.
        </p>
        <div className="bg-white p-2">
          <iframe
            id="paytriframe"
            title="PayTR güvenli ödeme"
            src={`https://www.paytr.com/odeme/guvenli/${token}`}
            className="block min-h-[640px] w-full border-0"
            scrolling="no"
          />
        </div>
        <Script
          src="https://www.paytr.com/js/iframeResizer.min.js"
          onReady={() => window.iFrameResize?.({}, "#paytriframe")}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <form onSubmit={onSubmit} onInput={clearErrorOnInput(setErrors)} noValidate className="space-y-8 lg:col-span-7">
        <h2 className="font-display text-3xl font-black italic text-white">Fatura bilgileri</h2>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="relative">
            <input id="name" name="name" placeholder="Ad Soyad" className={field} autoComplete="name" />
            <label htmlFor="name" className={label}>AD SOYAD *</label>
            {errors.name && <p className="mt-2 text-sm text-red-400">{errors.name}</p>}
          </div>
          <div className="relative">
            <input id="phone" name="phone" type="tel" placeholder="Telefon" className={field} autoComplete="tel" />
            <label htmlFor="phone" className={label}>TELEFON *</label>
            {errors.phone && <p className="mt-2 text-sm text-red-400">{errors.phone}</p>}
          </div>
        </div>
        <div className="relative">
          <input id="email" name="email" type="email" placeholder="E-posta" className={field} autoComplete="email" />
          <label htmlFor="email" className={label}>E-POSTA *</label>
          {errors.email && <p className="mt-2 text-sm text-red-400">{errors.email}</p>}
        </div>
        <div className="relative">
          <textarea
            id="address"
            name="address"
            rows={3}
            placeholder="Adres"
            className={`${field} resize-none`}
            autoComplete="street-address"
          />
          <label htmlFor="address" className={label}>FATURA ADRESİ *</label>
          {errors.address && <p className="mt-2 text-sm text-red-400">{errors.address}</p>}
        </div>

        {serverError && (
          <p role="alert" className="border-l-4 border-red-400 bg-red-400/10 p-4 text-red-200">
            {serverError}{" "}
            <a href={contact.whatsapp} target="_blank" rel="noopener noreferrer" className="underline">
              WhatsApp&apos;tan yaz
            </a>
          </p>
        )}
        {serverError && trackingCode && <div className="border border-white/15 p-4"><p className="text-sm text-mist">Bu denemeye ait takip kodun:</p><code className="block break-all text-volt">{trackingCode}</code><Link href={`/siparis-takip#kod=${trackingCode}`} className="mt-2 inline-block text-sm underline">Siparişi sorgula</Link></div>}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex -skew-x-6 items-center bg-volt px-8 py-4 font-display text-xl font-bold tracking-wide text-ink transition-colors hover:bg-white disabled:opacity-60"
        >
          <span className="inline-flex skew-x-6 items-center gap-3">
            {loading ? (
              <>
                <Loader2 className="size-5 animate-spin" /> Hazırlanıyor…
              </>
            ) : (
              <>
                Kartla Öde · {formatPrice(total)} <ArrowRight className="size-5" strokeWidth={2.5} />
              </>
            )}
          </span>
        </button>
        <p className="flex items-center gap-2 text-sm text-mist">
          <Lock className="size-4 text-volt" /> Ödeme PayTR altyapısıyla 3D Secure olarak alınır.
        </p>
      </form>

      <aside className="lg:col-span-5">
        <div className="lg:sticky lg:top-32">
          <OrderSummary total={total} count={count}>
            <ul className="mt-6 space-y-4 border-t border-white/10 pt-6">
              {items.map((p) => (
                <li key={p.slug} className="flex items-center gap-4">
                  <div className="relative size-14 shrink-0 overflow-hidden border border-white/10">
                    <Image src={p.image} alt="" fill sizes="56px" className="object-cover" />
                  </div>
                  <span className="flex-1 text-sm text-white">{p.title}</span>
                  <span className="font-display text-lg font-bold text-white">
                    {formatPrice(p.price)}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/sepet"
              className="mt-6 inline-block text-sm text-mist underline-offset-4 hover:text-white hover:underline"
            >
              Sepeti düzenle
            </Link>
          </OrderSummary>
        </div>
      </aside>
    </div>
  );
}
