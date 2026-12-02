import "server-only";
import { createHash } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "./db";

export const noStore = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
export const digest = (value: string) => createHash("sha256").update(value).digest("hex");

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const expected = process.env.SITE_URL || new URL(request.url).origin;
  return origin === new URL(expected).origin;
}

export async function allowRequest(request: Request, scope: string, limit: number, windowSeconds: number) {
  // The reverse proxy must overwrite X-Forwarded-For; do not expose the app port directly in production.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const window = Math.floor(Date.now() / (windowSeconds * 1000));
  const key = digest(`${scope}:${ip}:${window}`);
  await db().execute("INSERT INTO request_limits (bucket_key, expires_at) VALUES (?, ?) ON DUPLICATE KEY UPDATE attempts = attempts + 1", [key, new Date((window + 1) * windowSeconds * 1000)]);
  const [rows] = await db().execute<RowDataPacket[]>("SELECT attempts FROM request_limits WHERE bucket_key = ?", [key]);
  await db().execute("DELETE FROM request_limits WHERE expires_at < UTC_TIMESTAMP(3) LIMIT 100");
  return Number(rows[0]?.attempts) <= limit;
}
