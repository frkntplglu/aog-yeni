import "server-only";
import { access } from "node:fs/promises";
import path from "node:path";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "./db";
import { uploadedImagePath } from "./product-images";
import { validateProduct, type ManagedProduct, type Product, type ProductCategory, type ProductGroup } from "@/lib/products/types";

interface ProductRow extends RowDataPacket {
  slug: string; title: string; product_group: ProductGroup; category: ProductCategory; price_kurus: number | string;
  old_price_kurus: number | string | null; duration: string; image: string; summary: string; features: string[] | string;
  featured: number; active: number; sort_order: number;
}

function product(row: ProductRow): ManagedProduct {
  return { slug: row.slug, title: row.title, group: row.product_group, category: row.category, price: Number(row.price_kurus) / 100,
    ...(row.old_price_kurus !== null ? { oldPrice: Number(row.old_price_kurus) / 100 } : {}), duration: row.duration, image: row.image,
    summary: row.summary, features: typeof row.features === "string" ? JSON.parse(row.features) : row.features,
    featured: Boolean(row.featured), active: Boolean(row.active), sortOrder: row.sort_order };
}

export async function listProducts(includeInactive = false): Promise<ManagedProduct[]> {
  const [rows] = await db().query<ProductRow[]>(`SELECT * FROM products ${includeInactive ? "" : "WHERE active = TRUE"} ORDER BY sort_order, created_at, slug`);
  return rows.map(product);
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  const [rows] = await db().execute<ProductRow[]>("SELECT * FROM products WHERE slug = ? AND active = TRUE", [slug]);
  return rows[0] ? product(rows[0]) : undefined;
}

export async function productsForCheckout(slugs: string[]): Promise<Product[]> {
  if (!slugs.length) return [];
  const [rows] = await db().execute<ProductRow[]>(`SELECT * FROM products WHERE active = TRUE AND slug IN (${slugs.map(() => "?").join(",")})`, slugs);
  const bySlug = new Map(rows.map(row => [row.slug, product(row)]));
  return slugs.flatMap(slug => { const item = bySlug.get(slug); return item ? [item] : []; });
}

export async function saveProduct(input: unknown, existing: boolean) {
  const p = validateProduct(input);
  await access(uploadedImagePath(p.image) ?? path.join(process.cwd(), "public", p.image));
  const values = [p.title, p.group, p.category, Math.round(p.price * 100), p.oldPrice == null ? null : Math.round(p.oldPrice * 100), p.duration, p.image, p.summary ?? "", JSON.stringify(p.features), Boolean(p.featured), p.active, p.sortOrder, p.slug];
  if (existing) {
    const [rows] = await db().execute<RowDataPacket[]>("SELECT slug FROM products WHERE slug = ?", [p.slug]);
    if (!rows.length) return false;
    await db().execute("UPDATE products SET title = ?, product_group = ?, category = ?, price_kurus = ?, old_price_kurus = ?, duration = ?, image = ?, summary = ?, features = ?, featured = ?, active = ?, sort_order = ? WHERE slug = ?", values);
  } else {
    await db().execute("INSERT INTO products (title, product_group, category, price_kurus, old_price_kurus, duration, image, summary, features, featured, active, sort_order, slug) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", values);
  }
  return p;
}

export async function reorderProducts(slugs: string[]) {
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.query<RowDataPacket[]>("SELECT slug FROM products ORDER BY slug FOR UPDATE");
    const expected = new Set(rows.map(row => row.slug as string));
    if (rows.length !== slugs.length || new Set(slugs).size !== slugs.length || slugs.some(slug => !expected.has(slug))) {
      await connection.rollback();
      return false;
    }
    for (const [index, slug] of slugs.entries()) await connection.execute("UPDATE products SET sort_order = ? WHERE slug = ?", [index, slug]);
    await connection.commit();
    return true;
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
