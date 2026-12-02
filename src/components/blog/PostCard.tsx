import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, PlayCircle } from "lucide-react";
import type { Post } from "@/data/site";

export function PostCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden border border-white/10 bg-ink-2"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={post.image}
          alt={post.title}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-110"
        />
        {post.youtubeId && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 bg-ink/80 px-2 py-1 font-display text-sm font-bold text-volt">
            <PlayCircle className="size-4" /> VİDEO
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-mist">
          <span className="bg-white/10 px-2 py-0.5 font-semibold text-white">{post.tag}</span>
          {post.date}
        </div>
        <h3 className="font-display text-3xl font-extrabold italic leading-[0.95] text-white transition-colors group-hover:text-volt">
          {post.title}
        </h3>
        <p className="text-sm text-mist">{post.excerpt}</p>
        <ArrowUpRight className="mt-auto size-6 text-volt transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
      </div>
    </Link>
  );
}
