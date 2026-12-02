"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ExternalLink, LayoutDashboard, Package, ReceiptText, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import styles from "./orders.module.css";

export function AdminShell({ children, active, orderCount }: { children: ReactNode; active: "orders" | "products"; orderCount?: number }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/oturum", { method: "DELETE" });
      if (!response.ok) throw new Error();
      router.replace("/admin/giris"); router.refresh();
    } catch { setError("Oturum kapatılamadı. Tekrar dene."); setBusy(false); }
  }
  return <div className={`${styles.panel} ${styles.admin}`}><aside className={styles.sidebar}>
    <div className={styles.brand}><Logo size={50} /><span>YÖNETİM PANELİ</span></div>
    <span className={styles.navCaption}>ÇALIŞMA ALANI</span>
    <nav aria-label="Yönetim menüsü">
      <Link href="/admin" className={active === "orders" ? styles.navActive : ""} aria-current={active === "orders" ? "page" : undefined}><ReceiptText size={19} />Siparişler{orderCount != null && <span>{orderCount}</span>}</Link>
      <Link href="/admin/urunler" className={active === "products" ? styles.navActive : ""} aria-current={active === "products" ? "page" : undefined}><Package size={19} />Ürünler</Link>
      <Link href="/"><ExternalLink size={18} />Siteyi görüntüle</Link>
    </nav>
    <div className={styles.sidebarNote}><ShieldCheck size={22} /><strong>Kontrol sende.</strong><p>Ürünlerini ve siparişlerini tek bir yerden yönet.</p></div>
    <div className={styles.adminUser}><span className={styles.avatar}>AG</span><div><strong>Ali Osman Gürsoy</strong><small>Yönetim paneli</small></div></div>
  </aside><div className={styles.workspace}><header className={styles.topbar}><span><LayoutDashboard size={17} />Yönetim<span>/</span><strong>{active === "orders" ? "Siparişler" : "Ürünler"}</strong></span><div className={styles.topbarActions}><Link href="/" className={styles.siteLink}>Siteyi görüntüle<ArrowUpRight size={15} /></Link><button disabled={busy} onClick={logout}>{busy ? "Çıkılıyor…" : "Çıkış yap"}</button></div></header>{error && <p role="alert" className={styles.trackingError}>{error}</p>}{children}</div></div>;
}
