/**
 * Site içeriği bu klasördeki JSON dosyalarından okunur — güncellemek için
 * sadece ilgili .json dosyasını düzenle:
 *
 *   site.json             iletişim bilgileri, menü, anasayfa sloganı
 *   services.json         hizmetler (icon: dumbbell | salad | heart | pill | scan | message)
 *   about.json            hakkımda metni, istatistikler, zaman çizelgesi
 *   Ürünler ve fiyatlar MySQL üzerinden yönetilir; products.json ilk kurulum içindir.
 *   transformations.json  dönüşüm galerisi görselleri
 *   posts.json            blog yazıları
 *
 * Bu dosya JSON'ları tiplendirir ve build sırasında hatalı girişleri yakalar
 * (ör. yanlış grup adı, tekrar eden slug, eksik fiyat).
 */
import siteJson from "./site.json";
import servicesJson from "./services.json";
import aboutJson from "./about.json";
import transformationsJson from "./transformations.json";
import postsJson from "./posts.json";

// ---------- Types ----------

export type ServiceIcon = "dumbbell" | "salad" | "heart" | "pill" | "scan" | "message";
export type Service = { title: string; text: string; icon: ServiceIcon };

export type { Product, ProductGroup, ProductCategory } from "@/lib/products/types";

export type Post = {
  slug: string;
  title: string;
  tag: string;
  date: string;
  isoDate: string;
  image: string;
  excerpt: string;
  /** YouTube video id, when the post is a video post */
  youtubeId?: string;
  /** Short "in this video" bullet list */
  bullets?: string[];
  /** Body sections: optional heading + paragraphs */
  sections: { heading?: string; paragraphs: string[] }[];
};

export type Transformation = { id: number; src: string; alt: string };

// ---------- Validation (runs at build time) ----------

const SERVICE_ICONS: ServiceIcon[] = ["dumbbell", "salad", "heart", "pill", "scan", "message"];

function fail(file: string, msg: string): never {
  throw new Error(`[src/data/${file}] ${msg}`);
}

function uniqueSlugs(file: string, list: { slug: string }[]) {
  const seen = new Set<string>();
  for (const { slug } of list) {
    if (!/^[a-z0-9-]+$/.test(slug)) fail(file, `Geçersiz slug "${slug}" (sadece a-z, 0-9 ve -).`);
    if (seen.has(slug)) fail(file, `Slug iki kez kullanılmış: "${slug}".`);
    seen.add(slug);
  }
}

function checkServices(list: typeof servicesJson): Service[] {
  for (const s of list) {
    if (!SERVICE_ICONS.includes(s.icon as ServiceIcon))
      fail("services.json", `"${s.title}" için geçersiz icon "${s.icon}". Seçenekler: ${SERVICE_ICONS.join(", ")}.`);
  }
  return list as Service[];
}

function checkPosts(list: typeof postsJson): Post[] {
  uniqueSlugs("posts.json", list);
  for (const p of list as Post[]) {
    if (Number.isNaN(Date.parse(p.isoDate))) fail("posts.json", `"${p.slug}": isoDate geçerli bir tarih değil.`);
    if (!Array.isArray(p.sections)) fail("posts.json", `"${p.slug}": sections bir liste olmalı.`);
  }
  return list as Post[];
}

// ---------- Data ----------

export const contact = siteJson.contact;
export const nav = siteJson.nav;
export const hero = siteJson.hero;
export const services = checkServices(servicesJson);
export const about = aboutJson;
export const transformations: Transformation[] = transformationsJson;
export const posts = checkPosts(postsJson);

// ---------- Helpers ----------

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(n);
