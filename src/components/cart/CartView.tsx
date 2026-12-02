"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ShoppingBag, X } from "lucide-react";
import { formatPrice } from "@/data/site";
import { cart, useCart, useHydrated } from "@/lib/cart";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { MagneticButton } from "@/components/ui/MagneticButton";

export function CartView() {
  const hydrated = useHydrated();
  const { items, total, count, loading, error, reload, unavailableSlugs } = useCart();

  if (!hydrated || loading) return <div className="min-h-[40vh] text-mist" aria-busy>Sepet yükleniyor…</div>;
  if (error) return <div role="alert"><p className="text-red-300">{error}</p><button className="mt-4 text-volt underline" onClick={reload}>Tekrar dene</button></div>;

  if (count === 0) {
    return (
      <div className="flex flex-col items-start gap-6 py-10">
        <ShoppingBag className="size-14 text-white/30" />
        <p className="font-display text-4xl font-black italic text-white">Sepetin boş.</p>
        <p className="text-lg text-mist">Hedefine uygun programı seç, hemen başla.</p>
        <MagneticButton href="/egitimler">Programları Gör</MagneticButton>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <ul className="lg:col-span-8">
        {unavailableSlugs.map(slug => <li key={slug} className="flex flex-wrap justify-between gap-4 border border-red-400/30 p-5 text-red-200"><span>Bu eğitim artık satışta değil: {slug}</span><button onClick={() => cart.remove(slug)} className="underline">Sepetten çıkar</button></li>)}
        <AnimatePresence initial={false}>
          {items.map((p) => (
            <motion.li
              key={p.slug}
              layout
              exit={{ opacity: 0, x: -40, height: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-5 overflow-hidden border-b border-white/10 py-6"
            >
              <Link
                href={`/urun/${p.slug}`}
                className="relative size-24 shrink-0 overflow-hidden border border-white/10 md:size-28"
              >
                <Image src={p.image} alt="" fill sizes="112px" className="object-cover" />
              </Link>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-mist">
                  {p.duration}
                </span>
                <Link
                  href={`/urun/${p.slug}`}
                  className="mt-1 block font-display text-2xl font-extrabold italic leading-tight text-white hover:text-volt md:text-3xl"
                >
                  {p.title}
                </Link>
              </div>
              <div className="font-display text-2xl font-black text-volt md:text-3xl">
                {formatPrice(p.price)}
              </div>
              <button
                type="button"
                onClick={() => cart.remove(p.slug)}
                aria-label={`${p.title} ürününü sepetten çıkar`}
                className="grid size-10 shrink-0 place-items-center border border-white/15 text-white/70 transition-colors hover:border-red-400 hover:text-red-400"
              >
                <X className="size-5" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
        <Link
          href="/egitimler"
          className="mt-6 inline-flex font-display text-lg font-semibold tracking-wider text-white/70 hover:text-volt"
        >
          ← ALIŞVERİŞE DEVAM ET
        </Link>
      </ul>

      <aside className="lg:col-span-4">
        <div className="lg:sticky lg:top-32">
          <OrderSummary total={total} count={count}>
            {unavailableSlugs.length === 0 && <Link
              href="/odeme"
              className="mt-8 flex -skew-x-6 items-center justify-center bg-volt px-7 py-4 font-display text-xl font-bold tracking-wide text-ink transition-colors hover:bg-white"
            >
              <span className="inline-flex skew-x-6 items-center gap-3">
                Ödemeye Geç <ArrowRight className="size-5" strokeWidth={2.5} />
              </span>
            </Link>}
          </OrderSummary>
        </div>
      </aside>
    </div>
  );
}
