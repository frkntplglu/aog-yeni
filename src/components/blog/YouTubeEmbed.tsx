"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Play } from "lucide-react";

/**
 * Click-to-load YouTube player: shows the post cover until the user presses
 * play, so the heavy YouTube iframe never loads on page open (important on mobile).
 */
export function YouTubeEmbed({ id, title, poster }: { id: string; title: string; poster: string }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="relative aspect-video overflow-hidden bg-ink-2">
      <AnimatePresence initial={false}>
        {!playing && (
          <motion.button
            key="poster"
            type="button"
            onClick={() => setPlaying(true)}
            exit={{ opacity: 0 }}
            className="group absolute inset-0 z-10 text-left"
            aria-label={`Videoyu oynat: ${title}`}
          >
            <Image
              src={poster}
              alt=""
              fill
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/10" />
            <span className="absolute inset-0 grid place-items-center">
              <span className="relative grid size-24 place-items-center md:size-28">
                <span className="absolute inset-0 animate-ping rounded-full bg-volt/40 [animation-duration:2s]" />
                <span className="relative grid size-full place-items-center rounded-full bg-volt text-ink transition-transform duration-300 group-hover:scale-110">
                  <Play className="ml-1 size-10 fill-current" />
                </span>
              </span>
            </span>
            <span className="absolute bottom-5 left-5 right-5 font-display text-2xl font-extrabold italic text-white md:text-3xl">
              ▶ VİDEOYU İZLE
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      {playing && (
        <iframe
          className="absolute inset-0 size-full"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
    </div>
  );
}
