import type { Metadata } from "next";
import { OrderTracking } from "@/components/orders/OrderTracking";

export const metadata: Metadata = {
  title: "Sipariş Takip",
  description: "Sipariş kodunla ödeme durumunu ve satın aldığın paketin detaylarını takip et.",
  robots: { index: false, follow: false },
};

export default function OrderTrackingPage() {
  return <OrderTracking />;
}
