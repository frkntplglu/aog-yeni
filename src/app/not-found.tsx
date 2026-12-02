import Link from "next/link";
import { MagneticButton } from "@/components/ui/MagneticButton";

export default function NotFound() {
  return (
    <section className="grain relative flex min-h-[100svh] items-center overflow-hidden bg-navy pt-24">
      <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
      <div
        aria-hidden
        className="text-stroke pointer-events-none absolute -right-8 bottom-0 select-none font-display text-[40vw] font-black italic leading-[0.75] text-white/10"
      >
        404
      </div>
      <div className="relative mx-auto w-full max-w-[1500px] px-5 md:px-10">
        <div className="mb-6 flex items-center gap-3">
          <span className="h-[3px] w-10 bg-volt" />
          <span className="font-display text-lg font-semibold tracking-[0.2em] text-volt">404</span>
        </div>
        <h1 className="font-display text-[clamp(4rem,12vw,11rem)] font-black italic text-white">
          Sayfa yok.
          <br />
          <span className="text-volt">Bahane de yok.</span>
        </h1>
        <p className="mt-8 max-w-md text-xl text-white/75">
          Aradığın sayfa taşınmış ya da hiç var olmamış olabilir.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <MagneticButton href="/">Anasayfaya Dön</MagneticButton>
          <Link
            href="/blog"
            className="inline-flex items-center px-4 font-display text-xl font-bold text-white underline decoration-volt decoration-2 underline-offset-8"
          >
            Blog&apos;a git
          </Link>
        </div>
      </div>
    </section>
  );
}
