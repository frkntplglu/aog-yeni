"use client";

import { useRef, useState, useTransition, type FormEvent, type PointerEvent, type KeyboardEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ArrowUpRight, GripVertical, Package, Plus, Search, X } from "lucide-react";
import { productCategories, productGroups, validateProduct, type ManagedProduct } from "@/lib/products/types";
import { money } from "@/lib/orders/types";
import { Select } from "@/components/ui/Select";
import { AdminShell } from "./AdminShell";
import { ProductImageUpload } from "./ProductImageUpload";
import styles from "./orders.module.css";

type Arrangement = { source: ManagedProduct[]; slugs: string[] };
type DragState = { slug: string; startY: number; target: string; started: boolean; pointerId: number };

export function ProductsAdmin({ products }: { products: ManagedProduct[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<ManagedProduct | null>(null);
  const [existing, setExisting] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [arrangement, setArrangement] = useState<Arrangement | null>(null);
  const [draggingSlug, setDraggingSlug] = useState("");
  const [overSlug, setOverSlug] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
  const [refreshing, startRefresh] = useTransition();
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<DragState | null>(null);
  const table = useRef<HTMLTableElement>(null);
  const allInOrder = arrangement?.source === products
    ? arrangement.slugs.map(slug => products.find(product => product.slug === slug)).filter((product): product is ManagedProduct => Boolean(product))
    : products;
  const visible = allInOrder.filter(product => `${product.title} ${product.slug} ${product.group}`.toLocaleLowerCase("tr").includes(query.toLocaleLowerCase("tr")));

  function edit(product?: ManagedProduct) {
    if (savingOrder) return;
    setError(""); setExisting(Boolean(product));
    setFormKey(key => key + 1);
    setDraft(product ?? { slug: "", title: "", group: "CLEAN EAT STAY FIT", category: "Fitness", price: 0, duration: "", image: "", features: [], summary: "", featured: false, active: true, sortOrder: allInOrder.length });
    dialog.current?.showModal();
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || uploading) return;
    const form = new FormData(event.currentTarget);
    setError("");
    let value;
    try {
      value = validateProduct({ slug: form.get("slug"), title: form.get("title"), group: form.get("group"), category: form.get("category"), price: Number(form.get("price")), oldPrice: form.get("oldPrice") ? Number(form.get("oldPrice")) : undefined, duration: form.get("duration"), image: form.get("image"), summary: form.get("summary"), features: String(form.get("features") ?? "").split("\n").map(item => item.trim()).filter(Boolean), featured: form.has("featured"), active: form.has("active"), sortOrder: draft.sortOrder });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Bilgileri kontrol et."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/urunler", { method: existing ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value) });
      const body = await response.json();
      if (response.status === 401) { router.replace("/admin/giris"); return; }
      if (!response.ok) throw new Error(body.error || "Ürün kaydedilemedi.");
      dialog.current?.close();
      window.dispatchEvent(new Event("aog:catalog-refresh"));
      startRefresh(() => router.refresh());
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Ürün kaydedilemedi."); }
    finally { setBusy(false); }
  }

  async function persistOrder(slugs: string[]) {
    const previous = allInOrder.map(product => product.slug);
    setArrangement({ source: products, slugs });
    setOrderMessage("");
    setSavingOrder(true);
    try {
      const response = await fetch("/api/admin/urunler/siralama", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slugs }) });
      const result = await response.json();
      if (response.status === 401) { router.replace("/admin/giris"); return; }
      if (!response.ok) throw new Error(result.error || "Sıralama kaydedilemedi.");
      setOrderMessage("Sıralama kaydedildi.");
      window.dispatchEvent(new Event("aog:catalog-refresh"));
      startRefresh(() => router.refresh());
    } catch (cause) {
      setArrangement({ source: products, slugs: previous });
      setOrderMessage(cause instanceof Error ? cause.message : "Sıralama kaydedilemedi.");
    } finally { setSavingOrder(false); }
  }

  function moveProduct(slug: string, targetSlug: string) {
    const current = allInOrder.map(product => product.slug);
    const from = current.indexOf(slug); const to = current.indexOf(targetSlug);
    if (from < 0 || to < 0 || from === to) return;
    current.splice(to, 0, ...current.splice(from, 1));
    void persistOrder(current);
  }

  function pointerDown(event: PointerEvent<HTMLButtonElement>, slug: string) {
    if (savingOrder || event.button !== 0) return;
    drag.current = { slug, startY: event.clientY, target: slug, started: false, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent<HTMLButtonElement>) {
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    if (!state.started && Math.abs(event.clientY - state.startY) < 5) return;
    state.started = true;
    const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-product-slug]");
    if (row && table.current?.contains(row)) {
      state.target = row.dataset.productSlug || state.target;
      setOverSlug(state.target);
    }
    setDraggingSlug(state.slug);
  }

  function pointerEnd(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const state = drag.current;
    if (!state || state.pointerId !== event.pointerId) return;
    drag.current = null;
    setDraggingSlug(""); setOverSlug("");
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (state.started && !cancelled) moveProduct(state.slug, state.target);
  }

  function reorderWithKey(event: KeyboardEvent<HTMLButtonElement>, slug: string) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    const index = allInOrder.findIndex(product => product.slug === slug);
    const next = Math.max(0, Math.min(allInOrder.length - 1, index + (event.key === "ArrowUp" ? -1 : 1)));
    if (next !== index) moveProduct(slug, allInOrder[next].slug);
  }

  return <AdminShell active="products"><div className={styles.content}>
    <div className={styles.demoBanner}><span className={styles.demoDot} /><strong>Ürün yönetimi</strong><span>Değişiklikler siteye doğrudan yansır.</span></div>
    <div className={styles.heading}><div><div className={styles.eyebrow}>EĞİTİM KATALOĞU</div><h1>Ürünler<span>↗</span></h1><p>Paketlerini, fiyatlarını ve yayında olan eğitimleri yönet.</p></div><button className={styles.primaryButton} disabled={refreshing || savingOrder} onClick={() => edit()}><Plus size={17} />Ürün ekle</button></div>
    <section className={styles.orderSection} aria-label="Ürün listesi"><div className={styles.sectionHeading}><h2>Tüm ürünler<span>{products.length}</span></h2><span className={styles.sectionHint}>{products.filter(product => product.active).length} ürün yayında</span></div><div className={styles.toolbar}><label className={styles.search}><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Ürün veya grup ara…" aria-label="Ürün ara" /></label></div>
      {visible.length ? <div className={styles.tableScroll}><table ref={table} className={styles.table}><thead><tr><th><span className="sr-only">Sıralama</span></th><th>Ürün</th><th>Grup / Süre</th><th>Fiyat</th><th>Durum</th><th>Sıra</th><th><span className="sr-only">Düzenle</span></th></tr></thead><tbody>{visible.map(product => {
        const index = allInOrder.findIndex(item => item.slug === product.slug);
        return <tr key={product.slug} data-product-slug={product.slug} className={`${draggingSlug === product.slug ? styles.draggingRow : ""} ${overSlug === product.slug && draggingSlug !== product.slug ? styles.dragOverRow : ""}`}>
          <td className={styles.dragCell}><button type="button" className={styles.dragHandle} disabled={savingOrder} aria-label={`${product.title} sırasını değiştir`} aria-describedby="product-order-help" onPointerDown={event => pointerDown(event, product.slug)} onPointerMove={pointerMove} onPointerUp={event => pointerEnd(event)} onPointerCancel={event => pointerEnd(event, true)} onKeyDown={event => reorderWithKey(event, product.slug)}><GripVertical size={18} /></button></td>
          <td><div className={styles.person}><Image src={product.image} alt="" width={44} height={44} className={styles.productThumbnail} /><div><strong>{product.title}</strong><small>{product.slug}</small></div></div></td><td><strong>{product.group}</strong><small>{product.duration}</small></td><td><strong>{money(product.price)}</strong>{product.oldPrice && <small><s>{money(product.oldPrice)}</s></small>}</td><td><span className={`${styles.status} ${product.active ? styles.paid : styles.refunded}`}><span />{product.active ? "Yayında" : "Pasif"}</span>{product.featured && <small>Öne çıkan</small>}</td><td>{index + 1}</td><td><button className={styles.secondaryButton} disabled={savingOrder} onClick={() => edit(product)}>Düzenle<ArrowUpRight size={15} /></button></td>
        </tr>;
      })}</tbody></table><div id="product-order-help" className={styles.orderHelp}><span>{savingOrder ? "Sıralama kaydediliyor…" : orderMessage || "Sıralamak için tutamacı sürükle veya seçip ↑ ↓ tuşlarını kullan."}</span><span aria-hidden="true"><ArrowUp size={13} /><ArrowDown size={13} /></span></div></div> : <div className={styles.empty}><Package size={30} /><h3>Ürün bulunamadı</h3><p>Aramanı değiştir veya yeni bir ürün ekle.</p></div>}
    </section><footer className={styles.panelFooter}><span>© 2026 Ali Osman Gürsoy</span><span>CLEAN EAT STAY FIT · Ürün yönetimi</span></footer>
  </div><dialog ref={dialog} className={`${styles.dialog} ${styles.productDialog}`} aria-labelledby="product-dialog-title" onCancel={event => { if (busy || uploading) event.preventDefault(); }}>
    {draft && <><div className={styles.dialogHeader}><h2 id="product-dialog-title">{existing ? "Ürünü düzenle" : "Yeni ürün"}</h2><button className={styles.iconButton} disabled={busy || uploading} onClick={() => dialog.current?.close()} aria-label="Formu kapat"><X size={20} /></button></div>
      <form onSubmit={save} className={styles.productForm} key={formKey}>
        <label className={styles.fullField}>Ürün adı<input name="title" defaultValue={draft.title} required maxLength={200} disabled={busy} /></label>
        <label className={styles.fullField}>Ürün bağlantısı<input name="slug" defaultValue={draft.slug} readOnly={existing} required maxLength={120} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="12-haftalik-program" disabled={busy} /><small>{existing ? "Mevcut ürünün bağlantısı sabittir." : "Küçük harf, rakam ve tire kullan."}</small></label>
        <label>Grup<Select name="group" label="Grup" defaultValue={draft.group} options={productGroups.map(group => ({ value: group, label: group }))} disabled={busy} searchable={false} /></label>
        <label>Kategori<Select name="category" label="Kategori" defaultValue={draft.category} options={productCategories.map(category => ({ value: category, label: category }))} disabled={busy} searchable={false} /></label>
        <label>Satış fiyatı (TL)<input name="price" type="number" step=".01" min=".01" max="10000000" defaultValue={draft.price || ""} required disabled={busy} /></label>
        <label>Eski fiyat (isteğe bağlı)<input name="oldPrice" type="number" step=".01" min=".01" max="10000000" defaultValue={draft.oldPrice ?? ""} disabled={busy} /></label>
        <label className={styles.fullField}>Süre<input name="duration" defaultValue={draft.duration} required maxLength={80} placeholder="12 Hafta" disabled={busy} /></label>
        <div className={styles.fullField}><span className={styles.fieldLabel}>Ürün görseli</span><ProductImageUpload value={draft.image} onChange={image => setDraft(current => current ? { ...current, image } : current)} disabled={busy} onBusyChange={setUploading} /></div>
        <label className={styles.fullField}>Kısa açıklama<textarea name="summary" defaultValue={draft.summary} maxLength={3000} rows={3} disabled={busy} /></label>
        <label className={styles.fullField}>Pakete dahil olanlar<textarea name="features" defaultValue={draft.features.join("\n")} rows={5} disabled={busy} /><small>Her özelliği ayrı bir satıra yaz.</small></label>
        <label className={styles.checkboxField}><input type="checkbox" name="active" defaultChecked={draft.active} disabled={busy} />Yayında</label>
        <label className={styles.checkboxField}><input type="checkbox" name="featured" defaultChecked={draft.featured} disabled={busy} />Ana sayfada öne çıkar</label>
        {error && <p role="alert" className={`${styles.trackingError} ${styles.fullField}`}>{error}</p>}
        <div className={`${styles.formActions} ${styles.fullField}`}><button type="button" className={styles.secondaryButton} onClick={() => dialog.current?.close()} disabled={busy || uploading}>Vazgeç</button><button className={styles.primaryButton} disabled={busy || uploading}>{uploading ? "Görsel yükleniyor…" : busy ? "Kaydediliyor…" : "Kaydet"}</button></div>
      </form></>}
  </dialog></AdminShell>;
}
