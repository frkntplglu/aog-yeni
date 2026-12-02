import "server-only";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "./db";
import { digest } from "./security";

const derive = promisify(scrypt);
export const adminCookie = "aog_admin_session";
export const sessionSeconds = 12 * 60 * 60;
export async function verifyAdminCredentials(email: string, password: string) {
  if (password.length > 512 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !/^[\x21-\x7e]+$/.test(email.trim())) return null;
  const [rows] = await db().execute<RowDataPacket[]>("SELECT id, password_hash FROM admins WHERE email = ?", [email.trim().toLowerCase()]);
  const admin = rows[0];
  const encoded = admin?.password_hash ?? `scrypt:${"0".repeat(32)}:${"0".repeat(128)}`;
  if (!/^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/.test(encoded)) return null;
  const [, salt, expected] = encoded.split(":");
  const actual = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && admin ? { id: admin.id as number, credentialHash: digest(encoded) } : null;
}

export async function createAdminSession(admin: { id: number; credentialHash: string }) {
  const token = randomBytes(32).toString("hex");
  await db().execute("DELETE FROM admin_sessions WHERE expires_at < UTC_TIMESTAMP(3)");
  await db().execute("INSERT INTO admin_sessions (token_hash, credential_hash, expires_at, admin_id) VALUES (?, ?, ?, ?)", [digest(token), admin.credentialHash, new Date(Date.now() + sessionSeconds * 1000), admin.id]);
  return token;
}

export async function isAdmin() {
  const token = (await cookies()).get(adminCookie)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return false;
  const [rows] = await db().execute<RowDataPacket[]>("SELECT s.token_hash FROM admin_sessions s INNER JOIN admins a ON a.id = s.admin_id WHERE s.token_hash = ? AND s.credential_hash = SHA2(a.password_hash, 256) AND s.expires_at > UTC_TIMESTAMP(3)", [digest(token)]);
  return rows.length === 1;
}

export async function deleteAdminSession() {
  const token = (await cookies()).get(adminCookie)?.value;
  if (token) await db().execute("DELETE FROM admin_sessions WHERE token_hash = ?", [digest(token)]);
}

export function cookieOptions() {
  return { httpOnly: true, sameSite: "strict" as const, secure: new URL(process.env.SITE_URL ?? "http://localhost:3000").protocol === "https:", path: "/", maxAge: sessionSeconds };
}
