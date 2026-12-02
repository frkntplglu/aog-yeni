import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import mysql from "mysql2/promise";
import { databaseConfig } from "./env.mjs";

const connection = await mysql.createConnection(databaseConfig());
const lockName = `aog-migrate-${createHash("sha256").update(process.env.MYSQL_DATABASE).digest("hex").slice(0, 32)}`;
try {
  const [[lock]] = await connection.execute("SELECT GET_LOCK(?, 30) AS acquired", [lockName]);
  if (lock.acquired !== 1) throw new Error("Migration kilidi alınamadı.");
  await connection.execute("CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) PRIMARY KEY, checksum CHAR(64) NOT NULL, applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)) ENGINE=InnoDB");
  const files = (await readdir(new URL("../db/migrations/", import.meta.url))).filter(file => file.endsWith(".sql")).sort();
  for (const file of files) {
    const sql = await readFile(new URL(`../db/migrations/${file}`, import.meta.url), "utf8");
    const checksum = createHash("sha256").update(sql).digest("hex");
    const [existing] = await connection.execute("SELECT checksum FROM schema_migrations WHERE name = ?", [file]);
    if (existing.length) {
      if (existing[0].checksum !== checksum) throw new Error(`Uygulanmış migration değiştirilemez: ${file}`);
      continue;
    }
    // MySQL DDL commits implicitly. Migrations must be restart-safe; never enable multi-statements on the application pool.
    for (const statement of sql.split(/;\s*(?:\n|$)/).map(value => value.trim()).filter(Boolean)) {
      if (file === "003_admin_accounts.sql" && statement.startsWith("ALTER TABLE")) {
        const [columns] = await connection.execute("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'admin_sessions' AND COLUMN_NAME = 'admin_id'", [process.env.MYSQL_DATABASE]);
        if (columns.length) continue;
      }
      await connection.query(statement);
    }
    if (file === "002_products.sql") {
      const products = JSON.parse(await readFile(new URL("../src/data/products.json", import.meta.url), "utf8"));
      for (const [index, p] of products.entries()) {
        await connection.execute("INSERT INTO products (slug, title, product_group, category, price_kurus, old_price_kurus, duration, image, summary, features, featured, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE slug = slug",
          [p.slug, p.title, p.group, p.category, Math.round(p.price * 100), p.oldPrice == null ? null : Math.round(p.oldPrice * 100), p.duration, p.image, p.summary ?? "", JSON.stringify(p.features), Boolean(p.featured), index]);
      }
    }
    await connection.execute("INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)", [file, checksum]);
    console.log(`Uygulandı: ${file}`);
  }
  console.log("Veritabanı güncel.");
} finally {
  await connection.execute("SELECT RELEASE_LOCK(?)", [lockName]);
  await connection.end();
}
