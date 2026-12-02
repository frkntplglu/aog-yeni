import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Sepet",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <>
      <PageHero eyebrow="ALIŞVERİŞ" title="Sepet" />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <CartView />
        </div>
      </section>
    </>
  );
}
