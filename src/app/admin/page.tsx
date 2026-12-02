import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { OrdersPanel } from "@/components/orders/OrdersPanel";
import { isAdmin } from "@/lib/server/admin-auth";
import { listAdminOrders } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Sipariş yönetimi", robots: { index: false, follow: false } };

async function AdminOrders() {
  if (!await isAdmin()) redirect("/admin/giris");
  return <OrdersPanel orders={await listAdminOrders()} />;
}

export default function AdminPage() {
  return <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-ink text-mist">Siparişler yükleniyor…</div>}><AdminOrders /></Suspense>;
}
