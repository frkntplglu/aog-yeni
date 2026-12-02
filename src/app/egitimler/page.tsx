import type { Metadata } from "next";
import { PageHero } from "@/components/layout/PageHero";
import { ProductsGrid } from "@/components/ProductsGrid";
import { CtaBanner } from "@/components/layout/CtaBanner";
import { Suspense } from "react";
import { connection } from "next/server";
import { listProducts } from "@/lib/server/products";

async function Catalog() {
  await connection();
  return <ProductsGrid products={await listProducts()} />;
}

export const metadata: Metadata = {
  title: "Eğitimler",
  description:
    "CLEAN EAT STAY FIT programları, ileri seviye kür destekli programlar, yarışmacı paketleri ve tekil antrenman/beslenme programları.",
};

export default function EgitimlerPage() {
  return (
    <>
      <PageHero
        eyebrow="EĞİTİM PAKETLERİ"
        title="Eğitimler"
        subtitle="Başlangıçtan sahneye: hedefine uygun programı seç, planını hemen al."
      />
      <section className="bg-ink py-20 md:py-28">
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <Suspense fallback={<p className="py-16 text-mist" aria-busy>Eğitimler yükleniyor…</p>}><Catalog /></Suspense>
        </div>
      </section>
      <CtaBanner />
    </>
  );
}
