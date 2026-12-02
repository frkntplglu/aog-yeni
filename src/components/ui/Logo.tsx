import Image from "next/image";
import Link from "next/link";
import logo from "../../../public/images/aog-logo.png";

const LOGO_RATIO = logo.width / logo.height;

/** `size` is the rendered height in px; width follows the logo's aspect ratio. */
export function Logo({ className = "", size = 56 }: { className?: string; size?: number }) {
  return (
    <Link href="/" aria-label="Ali Osman Gürsoy — Anasayfa" className={`inline-flex ${className}`}>
      <Image
        src={logo}
        alt="Ali Osman Gürsoy logo"
        width={Math.round(size * LOGO_RATIO)}
        height={size}
        loading="eager"
      />
    </Link>
  );
}
