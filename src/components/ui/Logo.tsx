import Image from "next/image";
import Link from "next/link";

// Intrinsic aspect ratio of /images/aog-logo.png (1200×705).
const LOGO_RATIO = 1200 / 705;

/** `size` is the rendered height in px; width follows the logo's aspect ratio. */
export function Logo({ className = "", size = 56 }: { className?: string; size?: number }) {
  return (
    <Link href="/" aria-label="Ali Osman Gürsoy — Anasayfa" className={`inline-flex ${className}`}>
      <Image
        src="/images/aog-logo.png"
        alt="Ali Osman Gürsoy logo"
        width={Math.round(size * LOGO_RATIO)}
        height={size}
        loading="eager"
      />
    </Link>
  );
}
