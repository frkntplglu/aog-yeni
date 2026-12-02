import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, MessageCircle, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";
import { RevealText } from "@/components/ui/RevealText";
import { ProductCard } from "@/components/ui/ProductCard";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { CtaBanner } from "@/components/layout/CtaBanner";
import { contact, formatPrice } from "@/data/site";
import { getProduct, listProducts } from "@/lib/server/products";
import type { Product } from "@/lib/products/types";

const describe = (p: Product) =>
  p.summary ?? `${p.title}: ${p.features.join(", ")}.`;

export async function generateMetadata({ params }: PageProps<"/urun/[slug]">): Promise<Metadata> {
  await connection();
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  return {
    title: product.title,
    description: describe(product),
    alternates: { canonical: `/urun/${product.slug}` },
    openGraph: { title: product.title, description: describe(product), images: [product.image] },
  };
}

export default function ProductPage({ params }: PageProps<"/urun/[slug]">) {
  return <Suspense fallback={<div className="min-h-dvh bg-navy pt-40 text-center text-mist">Eğitim yükleniyor…</div>}><ProductDetails params={params} /></Suspense>;
}

async function ProductDetails({ params }: Pick<PageProps<"/urun/[slug]">, "params">) {
  await connection();
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const related = (await listProducts())
    .filter((p) => p.group === product.group && p.slug !== product.slug)
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: describe(product),
    image: product.image,
    brand: { "@type": "Brand", name: contact.brand },
    offers: {
      "@type": "Offer",
      price: product.price.toFixed(2),
      priceCurrency: "TRY",
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <section className="grain relative overflow-hidden bg-navy pb-16 pt-36 md:pb-24 md:pt-40">
        <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
        <div className="relative mx-auto max-w-[1500px] px-5 md:px-10">
          <Reveal y={20}>
            <Link
              href="/egitimler"
              className="group mb-10 inline-flex items-center gap-2 font-display text-lg font-semibold tracking-wider text-white/70 hover:text-volt"
            >
              <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
              TÜM EĞİTİMLER
            </Link>
          </Reveal>

          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <Reveal className="lg:col-span-6">
              <div className="relative aspect-square overflow-hidden border border-white/10 bg-ink-2">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  preload
                  sizes="(min-width: 1024px) 45vw, 100vw"
                  className="object-cover"
                />
                <span className="absolute left-5 top-5 -skew-x-12 bg-volt px-4 py-1.5 font-display text-xl font-bold text-ink">
                  <span className="inline-block skew-x-12">{product.duration}</span>
                </span>
              </div>
            </Reveal>

            <div className="flex flex-col lg:col-span-6 lg:pt-4">
              <Reveal y={20} className="mb-5 flex items-center gap-3">
                <span className="h-[3px] w-10 bg-volt" />
                <span className="font-display text-lg font-semibold tracking-[0.2em] text-volt">
                  {product.group === "Tekil" ? "TEKİL PROGRAM" : product.group.toLocaleUpperCase("tr")}
                </span>
              </Reveal>
              <RevealText
                as="h1"
                immediate
                text={product.title}
                className="font-display text-[clamp(3rem,6vw,5.5rem)] font-black italic text-white"
              />

              <Reveal delay={0.2} className="mt-8 flex items-end gap-4 border-y border-white/10 py-6">
                <span className="font-display text-6xl font-black text-volt">
                  {formatPrice(product.price)}
                </span>
                {product.oldPrice && (
                  <span className="pb-2 text-xl text-mist line-through">
                    {formatPrice(product.oldPrice)}
                  </span>
                )}
              </Reveal>

              {product.summary && (
                <Reveal delay={0.25} className="mt-6">
                  <p className="text-lg leading-relaxed text-white/80">{product.summary}</p>
                </Reveal>
              )}

              <Reveal delay={0.3} className="mt-8">
                <AddToCartButton slug={product.slug} />
              </Reveal>

              <Reveal delay={0.35} className="mt-8 grid gap-3 text-sm text-mist sm:grid-cols-3">
                <span className="flex items-center gap-2">
                  <ShieldCheck className="size-5 shrink-0 text-volt" /> PayTR ile güvenli ödeme
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="size-5 shrink-0 text-volt" /> Süre: {product.duration}
                </span>
                <a
                  href={contact.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-white"
                >
                  <MessageCircle className="size-5 shrink-0 text-volt" /> Sorun mu var? WhatsApp
                </a>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-ink py-20 md:py-28">
        <div className="mx-auto max-w-[1500px] px-5 md:px-10">
          <h2 className="font-display text-[clamp(2.75rem,6vw,5rem)] font-black italic text-white">
            Pakete dahil
          </h2>
          <ul className="mt-10 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {product.features.map((f, i) => (
              <li key={f} className="flex items-center gap-4 bg-ink p-6">
                <span className="font-display text-3xl font-black italic text-white/20">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Check className="size-5 shrink-0 text-volt" strokeWidth={3} />
                <span className="text-lg text-white">{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {related.length > 0 && (
        <section className="bg-navy py-20 md:py-28">
          <div className="mx-auto max-w-[1500px] px-5 md:px-10">
            <h2 className="font-display text-[clamp(2.75rem,6vw,5rem)] font-black italic text-white">
              Benzer programlar
            </h2>
            <div
              className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
              style={{ perspective: 1200 }}
            >
              {related.map((p, i) => (
                <ProductCard key={p.slug} product={p} index={i} />
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBanner />
    </>
  );
}
