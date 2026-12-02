"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag } from "lucide-react";
import { useCart, useHydrated } from "@/lib/cart";

export function CartButton({ onNavigate }: { onNavigate?: () => void }) {
  const hydrated = useHydrated();
  const { count } = useCart();
  const n = hydrated ? count : 0;

  return (
    <Link
      href="/sepet"
      onClick={onNavigate}
      aria-label={n ? `Sepet, ${n} ürün` : "Sepet"}
      className="relative grid size-12 place-items-center border border-white/20 text-white transition-colors hover:border-volt hover:text-volt"
    >
      <ShoppingBag className="size-5" />
      <AnimatePresence>
        {n > 0 && (
          <motion.span
            key={n}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            className="absolute -right-2 -top-2 grid size-6 place-items-center bg-volt font-display text-sm font-bold text-ink"
          >
            {n}
          </motion.span>
        )}
      </AnimatePresence>
    </Link>
  );
}
