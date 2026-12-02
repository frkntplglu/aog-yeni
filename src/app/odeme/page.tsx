import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { CheckoutForm } from "@/components/cart/CheckoutForm";

export const metadata: Metadata = {
  title: "Ödeme",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <>
      <PageHero eyebrow="GÜVENLİ ÖDEME" title="Ödeme" />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <CheckoutForm />
        </div>
      </section>
    </>
  );
}
