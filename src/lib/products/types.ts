export const productGroups = ["CLEAN EAT STAY FIT", "İleri Seviye", "Yarışmacı", "Tekil"] as const;
export const productCategories = ["Beslenme", "Fitness"] as const;
export type ProductGroup = typeof productGroups[number];
export type ProductCategory = typeof productCategories[number];
export type Product = {
  slug: string; title: string; group: ProductGroup; category: ProductCategory;
  price: number; oldPrice?: number; duration: string; image: string;
  featured?: boolean; summary?: string; features: string[];
};
export type ManagedProduct = Product & { active: boolean; sortOrder: number };

export function validateProduct(value: unknown): ManagedProduct {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Ürün bilgileri geçersiz.");
  const p = value as Record<string, unknown>;
  const text = (key: string, max: number) => typeof p[key] === "string" ? (p[key] as string).trim().slice(0, max) : "";
  const slug = text("slug", 120), title = text("title", 200), duration = text("duration", 80), image = text("image", 300);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !title || !duration) throw new Error("Ürün bağlantısı, adı ve süresi zorunlu.");
  if (!productGroups.includes(p.group as ProductGroup) || !productCategories.includes(p.category as ProductCategory)) throw new Error("Geçerli bir grup ve kategori seç.");
  if (typeof p.price !== "number" || !Number.isFinite(p.price) || p.price < .01 || p.price > 10000000 || Math.abs(p.price * 100 - Math.round(p.price * 100)) > 1e-6) throw new Error("Fiyat pozitif olmalı ve en fazla iki ondalık basamak içermeli.");
  if (p.oldPrice != null && (typeof p.oldPrice !== "number" || !Number.isFinite(p.oldPrice) || p.oldPrice <= p.price || p.oldPrice > 10000000 || Math.abs(p.oldPrice * 100 - Math.round(p.oldPrice * 100)) > 1e-6)) throw new Error("Eski fiyat satış fiyatından büyük olmalı.");
  const existingImage = /^\/images\/[a-zA-Z0-9/_(). -]+\.(?:png|jpe?g|webp|avif)$/i.test(image) && !image.includes("..");
  const uploadedImage = /^\/api\/urun-gorselleri\/[a-f0-9]{32}\.webp$/.test(image);
  if (!existingImage && !uploadedImage) throw new Error("Bir ürün fotoğrafı yükle.");
  if (!Array.isArray(p.features) || p.features.length > 40 || p.features.some(f => typeof f !== "string" || !f.trim() || f.length > 300)) throw new Error("Paket özellikleri geçersiz.");
  if (typeof p.active !== "boolean" || typeof p.featured !== "boolean" || !Number.isInteger(p.sortOrder) || Number(p.sortOrder) < 0 || Number(p.sortOrder) > 9999) throw new Error("Yayın ve sıralama bilgileri geçersiz.");
  return { slug, title, duration, image, group: p.group as ProductGroup, category: p.category as ProductCategory, price: p.price, oldPrice: p.oldPrice == null ? undefined : p.oldPrice as number, summary: text("summary", 3000), features: p.features.map(f => (f as string).trim()), active: p.active, featured: p.featured, sortOrder: p.sortOrder as number };
}
