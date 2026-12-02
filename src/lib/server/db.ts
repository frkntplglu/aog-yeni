import "server-only";
import mysql, { type Pool } from "mysql2/promise";

const globalDb = globalThis as typeof globalThis & { aogPool?: Pool };

export function db(): Pool {
  if (globalDb.aogPool) return globalDb.aogPool;
  const { MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE } = process.env;
  if (!MYSQL_HOST || !MYSQL_USER || !MYSQL_PASSWORD || !MYSQL_DATABASE) throw new Error("MySQL ortam değişkenleri eksik.");
  const pool = mysql.createPool({
    host: MYSQL_HOST, port: Number(process.env.MYSQL_PORT ?? 3306), user: MYSQL_USER,
    password: MYSQL_PASSWORD, database: MYSQL_DATABASE, connectionLimit: 5,
    waitForConnections: true, queueLimit: 20, connectTimeout: 10000,
    timezone: "Z", charset: "utf8mb4", dateStrings: true,
    ...(process.env.MYSQL_SSL === "true" ? { ssl: { rejectUnauthorized: true } } : {}),
  });
  pool.on("connection", connection => { connection.query("SET time_zone = '+00:00'"); });
  globalDb.aogPool = pool;
  return globalDb.aogPool;
}
