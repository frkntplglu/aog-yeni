import { existsSync } from "node:fs";

// Shell variables win; .env.local takes precedence over .env, matching Next.js.
for (const path of [".env.local", ".env"]) {
  if (existsSync(path)) process.loadEnvFile(path);
}

export function databaseConfig() {
  const { MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE } = process.env;
  if (!MYSQL_HOST || !MYSQL_USER || !MYSQL_PASSWORD || !MYSQL_DATABASE) throw new Error("MySQL değişkenleri eksik. .env.example dosyasını .env olarak kopyalayın.");
  return { host: MYSQL_HOST, port: Number(process.env.MYSQL_PORT ?? 3306), user: MYSQL_USER, password: MYSQL_PASSWORD, database: MYSQL_DATABASE, timezone: "Z", charset: "utf8mb4", ...(process.env.MYSQL_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}) };
}
