import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MessageCircle } from "lucide-react";
import { RevealText } from "@/components/ui/RevealText";
import { Reveal } from "@/components/ui/Reveal";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { YouTubeEmbed } from "@/components/blog/YouTubeEmbed";
import { PostCard } from "@/components/blog/PostCard";
import { CtaBanner } from "@/components/layout/CtaBanner";
import { InstagramIcon, YoutubeIcon } from "@/components/ui/BrandIcons";
import { contact, getPost, posts } from "@/data/site";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.isoDate,
      images: [post.image],
    },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const index = posts.findIndex((p) => p.slug === post.slug);
  const next = posts[(index + 1) % posts.length];
  const others = posts.filter((p) => p.slug !== post.slug && p.slug !== next.slug).slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: post.isoDate,
    image: post.image,
    author: { "@type": "Person", name: contact.name },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      {/* Hero */}
      <section className="relative flex min-h-[78svh] items-end overflow-hidden bg-navy pb-16 pt-36 md:pb-24">
        <Image
          src={post.image}
          alt=""
          fill
          preload
          sizes="100vw"
          className="object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-navy/70 to-navy/30" />
        <div className="relative mx-auto w-full max-w-[1500px] px-5 md:px-10">
          <Reveal y={20}>
            <Link
              href="/blog"
              className="group mb-8 inline-flex items-center gap-2 font-display text-lg font-semibold tracking-wider text-white/70 hover:text-volt"
            >
              <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
              TÜM YAZILAR
            </Link>
            <div className="mb-6 flex flex-wrap items-center gap-3 text-sm uppercase tracking-[0.2em] text-white/70">
              <span className="-skew-x-12 bg-volt px-3 py-1 font-display text-base font-bold text-ink">
                <span className="inline-block skew-x-12">{post.tag}</span>
              </span>
              <time dateTime={post.isoDate}>{post.date}</time>
              <span>· {contact.name}</span>
            </div>
          </Reveal>
          <RevealText
            as="h1"
            immediate
            delay={0.2}
            stagger={0.05}
            text={post.title}
            className="max-w-6xl font-display text-[clamp(3.25rem,9vw,9rem)] font-black italic text-white"
          />
        </div>
      </section>

      {/* Body */}
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto grid max-w-[1500px] gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-16">
          <article className="lg:col-span-8">
            {post.youtubeId && (
              <Reveal>
                <YouTubeEmbed id={post.youtubeId} title={post.title} poster={post.image} />
              </Reveal>
            )}

            {post.bullets && (
              <Reveal delay={0.1} className="mt-10 border-l-4 border-volt bg-ink-2 p-6 md:p-8">
                <h2 className="font-display text-2xl font-bold tracking-wider text-volt">
                  BU VİDEODA
                </h2>
                <ol className="mt-5 space-y-4">
                  {post.bullets.map((b, i) => (
                    <li key={b} className="flex items-baseline gap-4">
                      <span className="font-display text-3xl font-black italic text-white/25">
                        0{i + 1}
                      </span>
                      <span className="text-lg text-white md:text-xl">{b}</span>
                    </li>
                  ))}
                </ol>
              </Reveal>
            )}

            <div className="mt-10 space-y-10">
              {post.sections.map((s, i) => (
                <Reveal key={i} delay={0.1}>
                  {s.heading && (
                    <h2 className="mb-5 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-black italic text-white">
                      {s.heading}
                    </h2>
                  )}
                  <div className="space-y-5">
                    {s.paragraphs.map((p, j) => (
                      <p
                        key={j}
                        className={`leading-relaxed text-white/80 ${
                          i === 0 && j === 0
                            ? "text-xl md:text-2xl first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-7xl first-letter:font-black first-letter:italic first-letter:leading-[0.8] first-letter:text-volt"
                            : "text-lg"
                        }`}
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal className="mt-14 flex flex-wrap items-center gap-4 border-t border-white/10 pt-8">
              <span className="font-display text-lg font-semibold tracking-wider text-mist">
                TAKİP ET:
              </span>
              <a
                href={contact.youtube}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 font-display text-lg font-bold text-white transition-colors hover:border-volt hover:bg-volt hover:text-ink"
              >
                <YoutubeIcon className="size-5" /> YouTube
              </a>
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-white/20 px-4 py-2 font-display text-lg font-bold text-white transition-colors hover:border-volt hover:bg-volt hover:text-ink"
              >
                <InstagramIcon className="size-5" /> {contact.instagramHandle}
              </a>
            </Reveal>
          </article>

          <aside className="lg:col-span-4">
            <div className="space-y-6 lg:sticky lg:top-28">
              <Reveal x={30} y={0} className="relative overflow-hidden bg-volt p-8 text-ink">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -right-4 -top-6 font-display text-[9rem] font-black italic leading-none text-ink/10"
                >
                  AOG
                </div>
                <h2 className="relative font-display text-5xl font-black italic">
                  Teoride kalma.
                </h2>
                <p className="relative mt-4 font-medium">
                  Sana özel antrenman ve beslenme planıyla bugün başla.
                </p>
                <div className="relative mt-6">
                  <MagneticButton href="/egitimler" variant="navy">
                    Programları Gör
                  </MagneticButton>
                </div>
              </Reveal>
              <Reveal x={30} y={0} delay={0.1}>
                <a
                  href={contact.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-4 border border-white/10 bg-ink-2 p-6 transition-colors hover:bg-navy"
                >
                  <span className="grid size-12 shrink-0 place-items-center bg-white text-ink transition-transform group-hover:-rotate-12">
                    <MessageCircle className="size-6" />
                  </span>
                  <span>
                    <span className="block font-display text-sm font-semibold tracking-[0.2em] text-mist">
                      SORUN MU VAR?
                    </span>
                    <span className="block font-display text-2xl font-bold text-white">
                      WhatsApp&apos;tan yaz
                    </span>
                  </span>
                </a>
              </Reveal>
            </div>
          </aside>
        </div>
      </section>

      {/* Next post */}
      <Link
        href={`/blog/${next.slug}`}
        className="group relative block overflow-hidden bg-navy py-16 md:py-24"
      >
        <span
          aria-hidden
          className="absolute inset-0 origin-left scale-x-0 bg-volt transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
        />
        <div className="relative mx-auto flex max-w-[1500px] items-end justify-between gap-8 px-5 md:px-10">
          <div>
            <span className="font-display text-lg font-semibold tracking-[0.2em] text-volt transition-colors group-hover:text-navy">
              SONRAKİ YAZI
            </span>
            <div className="mt-3 font-display text-[clamp(2.5rem,7vw,7rem)] font-black italic text-white transition-colors group-hover:text-ink">
              {next.title}
            </div>
          </div>
          <ArrowRight className="mb-4 size-12 shrink-0 text-volt transition-all duration-500 group-hover:translate-x-3 group-hover:text-ink md:size-20" />
        </div>
      </Link>

      {/* More posts */}
      {others.length > 0 && (
        <section className="bg-ink py-20 md:py-28">
          <div className="mx-auto max-w-[1500px] px-5 md:px-10">
            <h2 className="font-display text-[clamp(2.75rem,6vw,5rem)] font-black italic text-white">
              Diğer yazılar
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {others.map((p, i) => (
                <Reveal key={p.slug} delay={i * 0.08} className="h-full">
                  <PostCard post={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBanner />
    </>
  );
}
