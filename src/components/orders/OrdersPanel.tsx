"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowUpRight, Check, CheckCheck, ChevronLeft, ChevronRight, Clock3, Search, ShoppingBag, Wallet, X } from "lucide-react";
import { AdminShell } from "./AdminShell";
import { Select } from "@/components/ui/Select";
import { dateLabel, money, statuses, type AdminOrder, type OrderStatus } from "@/lib/orders/types";
import styles from "./orders.module.css";

function Status({ status }: { status: OrderStatus }) {
  return <span className={`${styles.status} ${styles[status]}`}><span />{statuses[status]}</span>;
}

export function OrdersPanel({ orders }: { orders: AdminOrder[] }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [period, setPeriod] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const filtered = orders.filter(order =>
    (filter === "all" || order.status === filter) &&
    (period === "all" || order.date.startsWith(period)) &&
    `${order.id} ${order.customer} ${order.email} ${order.product}`.toLocaleLowerCase("tr").includes(query.toLocaleLowerCase("tr")),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 5));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * 5, currentPage * 5);
  const paid = orders.filter(order => order.status === "paid");
  const pending = orders.filter(order => order.status === "pending");

  function openOrder(order: AdminOrder) {
    setSelected(order);
    dialog.current?.showModal();
  }

  function exportOrders() {
    const rows = [["Sipariş", "Müşteri", "E-posta", "Paket", "Tarih", "Tutar (TL)", "Durum"], ...filtered.map(order => [order.id, order.customer, order.email, `${order.product} / ${order.duration}`, dateLabel(order.date), String(order.amount), statuses[order.status]])];
    const blob = new Blob(["\uFEFF" + rows.map(row => row.map(cell => `"${(/^[=+\-@\t\r]/.test(cell) ? "'" + cell : cell).replaceAll('"', '""')}"`).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "aog-siparisler.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell active="orders" orderCount={orders.length}>
        <div className={styles.content}>
          <div className={styles.demoBanner}><span className={styles.demoDot} /><strong>Sipariş yönetimi</strong><span>Ödeme bildirimleriyle güncellenir.</span><button onClick={() => startRefresh(() => router.refresh())} disabled={refreshing} className={styles.refreshButton}>{refreshing ? "Yenileniyor…" : "Yenile"}</button></div>
          <div className={styles.heading}>
            <div><div className={styles.eyebrow}>SİPARİŞ YÖNETİMİ</div><h1>Siparişler<span>↗</span></h1><p>Tüm siparişler, ödeme durumları ve müşteri bilgileri bir arada.</p></div>
            <button className={styles.secondaryButton} onClick={exportOrders}><ArrowDownToLine size={17} /> Dışa aktar</button>
          </div>

          <div className={styles.stats}>
            {[{ label: "Toplam tahsilat", value: money(paid.filter(order => !order.testMode).reduce((total, order) => total + (order.collectedAmount ?? order.amount), 0)), detail: "Canlı ödemelerden (test hariç)", icon: Wallet }, { label: "Toplam sipariş", value: String(orders.length).padStart(2, "0"), detail: "Tüm sipariş kayıtları", icon: ShoppingBag }, { label: "Ödeme bekleyen", value: String(pending.length).padStart(2, "0"), detail: `${money(pending.reduce((total, order) => total + order.amount, 0))} bekleyen tutar`, icon: Clock3 }, { label: "Başarılı ödeme", value: `%${(orders.length ? Math.round(paid.length / orders.length * 100) : 0)}`, detail: `${paid.length} siparişin ödemesi alındı`, icon: CheckCheck }].map((stat, index) => <div key={stat.label} className={`${styles.stat} ${index === 0 ? styles.statHighlight : ""}`}><div><span>{stat.label}</span><stat.icon size={19} /></div><strong>{stat.value}</strong><small>{stat.detail}</small></div>)}
          </div>

          <section className={styles.orderSection} aria-label="Sipariş listesi">
            <div className={styles.sectionHeading}><h2>Tüm siparişler <span>{orders.length}</span></h2><span className={styles.sectionHint}>Sipariş kayıtları</span></div>
            <div className={styles.toolbar}>
              <div className={styles.tabs} role="group" aria-label="Ödeme durumuna göre filtrele">{(["all", "paid", "pending", "failed", "refunded"] as const).map(status => <button key={status} aria-pressed={filter === status} className={filter === status ? styles.tabActive : ""} onClick={() => { setFilter(status); setPage(1); }}>{status === "all" ? "Tümü" : statuses[status]}<span>{orders.filter(order => status === "all" || order.status === status).length}</span></button>)}</div>
              <div className={styles.searchRow}><label className={styles.search}><Search size={17} /><input aria-label="Sipariş ara" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Sipariş, müşteri veya paket ara…" /></label><Select label="Sipariş dönemi" value={period} onValueChange={value => { setPeriod(value); setPage(1); }} options={[{ value: "all", label: "Tüm tarihler" }, ...[...new Set(orders.map(order => order.date.slice(0, 7)))].map(month => ({ value: month, label: new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`)) }))]} className={styles.periodSelect} /></div>
            </div>

            {visible.length === 0 ? <div className={styles.empty}><Search size={32} /><h3>Sipariş bulunamadı</h3><p>Farklı bir arama veya filtreyle tekrar dene.</p><button className={styles.secondaryButton} onClick={() => { setQuery(""); setFilter("all"); setPeriod("all"); setPage(1); }}>Filtreleri temizle</button></div> : <div className={styles.tableScroll}><table className={styles.table}><thead><tr><th>Sipariş / Tarih</th><th>Müşteri</th><th>Paket</th><th>Tutar</th><th>Ödeme durumu</th><th><span className="sr-only">Detay</span></th></tr></thead><tbody>{visible.map(order => <tr key={order.id}><td><button className={styles.orderId} onClick={() => openOrder(order)}>#{order.id}</button><small>{dateLabel(order.date)}</small></td><td><div className={styles.person}><span className={styles.initials}>{order.customer.split(" ").map(part => part[0]).join("")}</span><div><strong>{order.customer}</strong><small>{order.email}</small></div></div></td><td><strong className={styles.productName}>{order.product}{order.testMode && <small>Test ödemesi</small>}</strong><small>{order.duration}</small></td><td className={styles.amount}>{money(order.amount)}</td><td><Status status={order.status} /></td><td><button onClick={() => openOrder(order)} className={styles.iconButton} aria-label={`${order.id} sipariş detayını aç`}><ArrowUpRight size={19} /></button></td></tr>)}</tbody></table></div>}

            <div className={styles.pagination}><span aria-live="polite">{filtered.length ? `${(currentPage - 1) * 5 + 1}–${Math.min(currentPage * 5, filtered.length)} / ${filtered.length} sipariş` : "0 sipariş"}</span><div><button className={styles.iconButton} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="Önceki sayfa"><ChevronLeft size={17} /></button><span>{currentPage} / {pages}</span><button className={styles.iconButton} disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)} aria-label="Sonraki sayfa"><ChevronRight size={17} /></button></div></div>
          </section>
          <footer className={styles.panelFooter}><span>© 2026 Ali Osman Gürsoy</span><span>CLEAN EAT STAY FIT <span className={styles.footerDot}>•</span> Yönetim paneli</span></footer>
        </div>

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="order-detail-title" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        {selected && <><div className={styles.dialogHeader}><div><span className={styles.eyebrow}>SİPARİŞ DETAYI</span><h2 id="order-detail-title">#{selected.id}</h2></div><button autoFocus className={styles.iconButton} aria-label="Detayı kapat" onClick={() => dialog.current?.close()}><X size={21} /></button></div><div className={styles.dialogContent}><Status status={selected.status} /><h3>{selected.product}</h3><p>{selected.duration}</p><dl className={styles.details}><div><dt>Sipariş tarihi</dt><dd>{dateLabel(selected.date)}</dd></div><div><dt>Müşteri</dt><dd>{selected.customer}</dd></div><div><dt>E-posta</dt><dd>{selected.email}</dd></div><div><dt>Telefon</dt><dd>{selected.phone}</dd></div><div><dt>Fatura adresi</dt><dd>{selected.address}</dd></div><div><dt>Ödeme yöntemi</dt><dd>Online ödeme / PayTR</dd></div><div><dt>Toplam tutar</dt><dd>{money(selected.amount)}</dd></div></dl><h4>Paketler</h4><ul className={styles.itemList}>{selected.items.map(item => <li key={item.slug}><span>{item.title} · {item.duration} × {item.quantity}</span><strong>{money(item.unitPriceKurus * item.quantity / 100)}</strong></li>)}</ul><h4>Ödeme geçmişi</h4><ol className={styles.timeline}><li><span><Check size={14} /></span><div><strong>Sipariş oluşturuldu</strong><small>{dateLabel(selected.date)}</small></div></li><li><span>{selected.status === "pending" ? <Clock3 size={14} /> : selected.status === "failed" ? <X size={14} /> : <Check size={14} />}</span><div><strong>{selected.status === "refunded" ? "Ödeme alındı" : statuses[selected.status]}</strong><small>{selected.status === "pending" ? "Ödeme onayı henüz gelmedi." : selected.status === "failed" ? "Ödeme tamamlanamadı. Tahsilat yapılmadı." : "Ödeme işlemi tamamlandı."}</small></div></li>{selected.status === "refunded" && <li><span><Check size={14} /></span><div><strong>İade edildi</strong><small>İade işlemi tamamlandı.</small></div></li>}</ol>{selected.failureReason && <p className={styles.trackingError}>{selected.failureReason}</p>}</div></>}
      </dialog>
    </AdminShell>
  );
}
