import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/server/admin-auth";
import { listProducts } from "@/lib/server/products";
import { ProductsAdmin } from "@/components/orders/ProductsAdmin";

export const metadata: Metadata = { title: "Ürün yönetimi", robots: { index: false, follow: false } };
async function Products() {
  if (!await isAdmin()) redirect("/admin/giris");
  return <ProductsAdmin products={await listProducts(true)} />;
}
export default function AdminProductsPage() {
  return <Suspense fallback={<div className="grid min-h-dvh place-items-center bg-ink text-mist">Ürünler yükleniyor…</div>}><Products /></Suspense>;
}
