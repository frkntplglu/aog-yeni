import type { Metadata } from "next";
import { CheckCircle2 } from "lucide-react";
import { PageHero } from "@/components/layout/PageHero";
import { PaymentReceipt } from "@/components/orders/PaymentReceipt";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { contact } from "@/data/site";

export const metadata: Metadata = {
  title: "Ödeme Sonucu",
  robots: { index: false },
};

export default function PaymentSuccessPage() {
  return (
    <>
      <PageHero eyebrow="TEŞEKKÜRLER" title="Ödeme sonucu" />
      <section className="bg-ink py-16 md:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-5 md:px-10">
          <CheckCircle2 className="size-14 text-volt" />
          <p className="text-xl leading-relaxed text-white/85">
            Ödeme işleminin güncel durumunu sipariş kodunla kontrol edebilirsin.
            Ödeme onaylandıktan sonra program sürecin mobil uygulamada devam eder.
          </p>
          <PaymentReceipt />
          <div className="flex flex-wrap gap-4">
            <MagneticButton href={contact.whatsapp} external>
              WhatsApp&apos;tan Yaz
            </MagneticButton>
            <MagneticButton href="/" variant="outline">
              Anasayfa
            </MagneticButton>
          </div>
        </div>
      </section>
    </>
  );
}
