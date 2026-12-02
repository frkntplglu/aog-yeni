"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ShoppingBag, ArrowRight } from "lucide-react";
import { cart, useCart, useHydrated } from "@/lib/cart";

export function AddToCartButton({ slug }: { slug: string }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const { slugs } = useCart();
  const inCart = hydrated && slugs.includes(slug);

  const btn =
    "inline-flex -skew-x-6 items-center justify-center px-7 py-4 font-display text-xl font-bold tracking-wide transition-colors";

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        onClick={() => {
          cart.add(slug);
          router.push("/odeme");
        }}
        className={`${btn} bg-volt text-ink hover:bg-white`}
      >
        <span className="inline-flex skew-x-6 items-center gap-3">
          Hemen Satın Al <ArrowRight className="size-5" strokeWidth={2.5} />
        </span>
      </button>
      {inCart ? (
        <Link href="/sepet" className={`${btn} border-2 border-volt text-volt hover:bg-volt hover:text-ink`}>
          <span className="inline-flex skew-x-6 items-center gap-3">
            <Check className="size-5" strokeWidth={2.5} /> Sepette — Sepete Git
          </span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => cart.add(slug)}
          className={`${btn} border-2 border-white/80 text-white hover:bg-white hover:text-ink`}
        >
          <span className="inline-flex skew-x-6 items-center gap-3">
            <ShoppingBag className="size-5" /> Sepete Ekle
          </span>
        </button>
      )}
    </div>
  );
}
