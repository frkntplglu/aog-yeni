"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Clock3, Headphones, ReceiptText, Search, Smartphone, X } from "lucide-react";
import { contact } from "@/data/site";
import { useTrackingCode } from "@/lib/order-code";
import { dateLabel, money, statuses, type PublicOrder } from "@/lib/orders/types";
import styles from "./orders.module.css";


const descriptions = {
  paid: "Ödemen alındı. Programına ve koçluk sürecine mobil uygulamadan devam edebilirsin.",
  pending: "Bu sipariş için henüz ödeme onayı alınmadı.",
  failed: "Ödeme işlemi tamamlanamadı. Destek almak için bizimle iletişime geçebilirsin.",
  refunded: "Bu siparişin iade işlemi tamamlandı.",
};

export function OrderTracking() {
  const savedCode = useTrackingCode();
  const [enteredCode, setCode] = useState<string | null>(null);
  const code = enteredCode ?? savedCode;
  const [result, setResult] = useState<PublicOrder | null>(null);
  const [error, setError] = useState("");

  const [busy, setBusy] = useState(false);
  const activeRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => activeRequest.current?.abort();
  }, []);

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = code.trim().replace(/^#/, "").toUpperCase();
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setCode(normalized);
    setResult(null);
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/siparis-takip", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: normalized }), cache: "no-store", signal: controller.signal });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Sipariş sorgulanamadı.");
      setResult(body.order);
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Sipariş sorgulanamadı.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function changeCode(value: string) {
    activeRequest.current?.abort();
    setBusy(false);
    setCode(value);
    setResult(null);
    setError("");
  }

  return (
    <div className={`${styles.panel} ${styles.customer}`}>
      <div className={styles.trackingContent}>
        <Link href="/" className={styles.back}><ArrowLeft size={16} /> Ana sayfaya dön</Link>
        <div className={styles.trackingLayout}>
          <div className={styles.trackingIntro}>
            <span className={styles.eyebrow}>CLEAN EAT STAY FIT / SİPARİŞ TAKİP</span>
            <h1>Siparişin<br />ne durumda<span>?</span></h1>
            <p>Sipariş kodunu gir, ödeme durumunu ve paketinin detaylarını hemen görüntüle.</p>
            <div className={styles.trackingSteps}>
              <div><span>01</span><p>Sipariş kodunu hazırla.<small>Satın alma işleminin ardından aldığın kod.</small></p></div>
              <div><span>02</span><p>Durumunu kontrol et.<small>Üyelik ve giriş işlemi olmadan.</small></p></div>
            </div>
            <div className={styles.trackingAppNote}><Smartphone size={21} /><p>Programın mobil uygulamada.<small>Buradan yalnızca sipariş ve ödeme durumunu takip edebilirsin.</small></p></div>
          </div>

          <div className={styles.trackingRight}>
            <section className={styles.trackingFormCard} aria-labelledby="tracking-form-title">
              <div className={styles.trackingFormIcon}><ReceiptText size={25} /></div>
              <h2 id="tracking-form-title">Siparişini sorgula</h2>
              <p>Tek ihtiyacın sipariş kodun.</p>
              <form onSubmit={lookup}>
                <label htmlFor="tracking-code">Sipariş kodu</label>
                <div className={`${styles.trackingInput} ${error ? styles.trackingInputError : ""}`}><Search size={19} /><input id="tracking-code" value={code} onChange={event => changeCode(event.target.value)} placeholder="AOG- ile başlayan takip kodun" required maxLength={64} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby={error ? "tracking-error" : "tracking-help"} /></div>
                <p id="tracking-help" className={styles.trackingHelp}>Kodun başındaki ve sonundaki boşluklar dikkate alınmaz.</p>
                {error && <p id="tracking-error" role="alert" className={styles.trackingError}>{error}</p>}
                <button type="submit" className={styles.trackingSubmit} disabled={busy}>{busy ? "Sorgulanıyor…" : "Siparişi sorgula"} <ArrowRight size={18} /></button>
              </form>
            </section>

            <div aria-live="polite" aria-atomic="true">
              {result && <section className={styles.trackingResult} aria-labelledby="tracking-result-title">
                <div className={styles.trackingResultTop}><span>#{result.id}</span><span className={`${styles.status} ${styles[result.status]}`}><span />{statuses[result.status]}</span></div>
                <div className={styles.trackingResultBody}>
                  <span className={styles.eyebrow}>{result.duration}</span>
                  <h2 id="tracking-result-title">{result.product}</h2>{result.testMode && <p className={styles.trackingHelp}>Test siparişi — gerçek tahsilat değildir.</p>}<ul className={styles.itemList}>{result.items.map(item => <li key={item.slug}><span>{item.title} · {item.duration} × {item.quantity}</span><strong>{money(item.unitPriceKurus * item.quantity / 100)}</strong></li>)}</ul>
                  <dl className={styles.details}><div><dt>Sipariş tarihi</dt><dd>{dateLabel(result.date)}</dd></div><div><dt>Ödeme yöntemi</dt><dd>Online ödeme / PayTR</dd></div><div><dt>Toplam tutar</dt><dd>{money(result.amount)}</dd></div></dl>
                  <div className={styles.trackingOutcome}><span>{result.status === "pending" ? <Clock3 size={18} /> : result.status === "failed" ? <X size={18} /> : <Check size={18} />}</span><div><strong>{statuses[result.status]}</strong><p>{descriptions[result.status]}</p></div></div>
                </div>
              </section>}
            </div>
            <a className={styles.trackingSupport} href={contact.whatsapp} target="_blank" rel="noopener noreferrer"><Headphones size={20} /><span>Kodunu bulamadın mı?<strong>Destek için bize ulaş.</strong></span><ArrowUpRight size={18} /></a>
          </div>
        </div>
        <footer className={styles.panelFooter}><span>© 2026 Ali Osman Gürsoy</span><span>CLEAN EAT STAY FIT <span className={styles.footerDot}>•</span> Sipariş takip</span></footer>
      </div>
    </div>
  );
}
