import type { Metadata } from "next";
import { XCircle } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { contact } from "@/data/site";
import { PaymentReceipt } from "@/components/orders/PaymentReceipt";

export const metadata: Metadata = {
  title: "Ödeme Tamamlanamadı",
  robots: { index: false },
};

export default function PaymentFailedPage() {
  return (
    <>
      <PageHero eyebrow="ÖDEME" title="Ödeme tamamlanamadı" />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-5 md:px-10">
          <XCircle className="size-14 text-red-400" />
          <p className="text-xl leading-relaxed text-white/85">
            Ödemen tamamlanamadı. Sepetin duruyor; kart
            bilgilerini kontrol edip tekrar deneyebilir ya da bize WhatsApp&apos;tan yazabilirsin.
          </p>
          <PaymentReceipt />
          <div className="flex flex-wrap gap-4">
            <MagneticButton href="/odeme">Tekrar Dene</MagneticButton>
            <MagneticButton href={contact.whatsapp} external variant="outline">
              WhatsApp&apos;tan Yaz
            </MagneticButton>
          </div>
        </div>
      </section>
    </>
  );
}
