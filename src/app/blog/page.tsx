import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, PlayCircle } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { Reveal } from "@/components/ui/Reveal";
import { PostCard } from "@/components/blog/PostCard";
import { posts } from "@/data/site";

export const metadata: Metadata = {
  title: "Blog",
  description: "Antrenman, beslenme ve supplement üzerine yazılar ve videolar.",
};

export default function BlogPage() {
  const [lead, ...rest] = posts;
  return (
    <>
      <PageHero
        eyebrow="BLOG"
        title="Bilgi = Güç"
        subtitle="Antrenman, beslenme ve supplement üzerine pratik yazılar ve videolar."
      />
      <section className="bg-ink py-20 md:py-28">
        <div className="mx-auto max-w-[1500px] space-y-6 px-5 md:px-10">
          <Reveal>
            <Link
              href={`/blog/${lead.slug}`}
              className="group grid overflow-hidden border border-white/10 bg-ink-2 lg:grid-cols-2"
            >
              <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto">
                <Image
                  src={lead.image}
                  alt={lead.title}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
                {lead.youtubeId && (
                  <span className="absolute inset-0 grid place-items-center">
                    <PlayCircle className="size-20 text-volt drop-shadow-lg transition-transform group-hover:scale-110" />
                  </span>
                )}
              </div>
              <div className="flex flex-col justify-between gap-10 p-8 md:p-12">
                <div className="flex items-center gap-3 text-sm uppercase tracking-[0.2em] text-mist">
                  <span className="bg-volt px-2 py-0.5 font-semibold text-ink">{lead.tag}</span>
                  {lead.date}
                </div>
                <div>
                  <h2 className="font-display text-[clamp(3rem,6vw,6rem)] font-black italic text-white transition-colors group-hover:text-volt">
                    {lead.title}
                  </h2>
                  <p className="mt-4 max-w-md text-lg text-mist">{lead.excerpt}</p>
                </div>
                <span className="inline-flex items-center gap-2 font-display text-xl font-bold text-volt">
                  Yazıyı Oku <ArrowUpRight className="size-5" />
                </span>
              </div>
            </Link>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {rest.map((p, i) => (
              <Reveal key={p.slug} delay={i * 0.08} className="h-full">
                <PostCard post={p} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
