"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { ImagePlus, LoaderCircle, Upload, X } from "lucide-react";
import styles from "./orders.module.css";

const MAX_SIZE = 8 * 1024 * 1024;

export function ProductImageUpload({ value, onChange, disabled, onBusyChange }: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  onBusyChange?: (busy: boolean) => void;
}) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/heic", "image/heif"]).has(file.type)) {
      setError("JPG, PNG, WebP veya AVIF türünde bir görsel seç.");
      return;
    }
    if (file.size > MAX_SIZE) {
      setError("Görsel en fazla 8 MB olabilir.");
      return;
    }
    const data = new FormData();
    data.set("image", file);
    setUploading(true);
    onBusyChange?.(true);
    try {
      const response = await fetch("/api/admin/urunler/gorsel", { method: "POST", body: data });
      const result = await response.json();
      if (response.status === 401) { router.replace("/admin/giris"); return; }
      if (!response.ok) throw new Error(result.error || "Görsel yüklenemedi.");
      onChange(result.image);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Görsel yüklenemedi.");
    } finally {
      setUploading(false);
      onBusyChange?.(false);
      if (input.current) input.current.value = "";
    }
  }

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled && !uploading) void upload(event.dataTransfer.files[0]);
  }

  function select(event: ChangeEvent<HTMLInputElement>) {
    void upload(event.currentTarget.files?.[0]);
  }

  return <div className={`${styles.imageUpload} ${value ? styles.imageUploadFilled : ""}`} onDragOver={event => event.preventDefault()} onDrop={drop}>
    <input type="hidden" name="image" value={value} />
    <input ref={input} className={styles.fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" onChange={select} disabled={disabled || uploading} />
    {value ? <Image src={value} alt="Ürün görseli önizlemesi" width={88} height={88} className={styles.uploadPreview} /> : <span className={styles.uploadIcon}>{uploading ? <LoaderCircle size={20} className={styles.spinning} /> : <ImagePlus size={20} />}</span>}
    <div className={styles.uploadCopy}>
      <strong>{uploading ? "Görsel yükleniyor…" : value ? "Ürün görseli hazır" : "Ürün görseli ekle"}</strong>
      <small>JPG, PNG, WebP veya AVIF · En fazla 8 MB</small>
      {error && <small role="alert" className={styles.uploadError}>{error}</small>}
    </div>
    {value && !uploading && <button type="button" className={styles.removeImage} onClick={() => onChange("")} disabled={disabled} aria-label="Ürün görselini kaldır"><X size={16} /></button>}
    <button type="button" className={styles.secondaryButton} onClick={() => input.current?.click()} disabled={disabled || uploading}>
      {uploading ? <LoaderCircle size={15} className={styles.spinning} /> : <Upload size={15} />}{value ? "Değiştir" : "Dosya seç"}
    </button>
  </div>;
}
