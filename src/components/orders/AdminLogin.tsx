"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import styles from "./orders.module.css";

export function AdminLogin() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/oturum", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Giriş yapılamadı.");
      router.replace("/admin");
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Giriş yapılamadı.");
    } finally { setBusy(false); }
  }
  return (
    <div className={`${styles.panel} ${styles.loginPage}`}>
      <div className={styles.loginBrand}><Logo size={64} /></div>
      <section className={styles.trackingFormCard}>
        <div className={styles.trackingFormIcon}><LockKeyhole size={24} /></div>
        <span className={styles.eyebrow}>YÖNETİM PANELİ</span>
        <h1 className={styles.loginTitle}>Hoş geldin.</h1>
        <p>Siparişleri yönetmek için giriş yap.</p>
        <form onSubmit={login}>
          <label htmlFor="admin-email">E-posta</label>
          <div className={styles.trackingInput}>
            <input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254} disabled={busy} />
          </div>
          <label className={styles.passwordLabel} htmlFor="admin-password">Şifre</label>
          <div className={styles.trackingInput}>
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              className={styles.passwordInput}
              autoComplete="current-password"
              required
              maxLength={512}
              disabled={busy}
            />
            <button
              type="button"
              className={styles.passwordToggle}
              onClick={() => setShowPassword(value => !value)}
              aria-label={showPassword ? "Parolayı gizle" : "Parolayı göster"}
              aria-controls="admin-password"
              aria-pressed={showPassword}
              disabled={busy}
            >
              {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
            </button>
          </div>
          {error && <p className={styles.trackingError} role="alert">{error}</p>}
          <button className={styles.trackingSubmit} disabled={busy}>
            {busy ? "Giriş yapılıyor…" : "Giriş yap"}<ArrowRight size={18} />
          </button>
        </form>
      </section>
    </div>
  );
}
