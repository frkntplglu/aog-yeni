#!/usr/bin/env node
import { randomBytes, scryptSync } from "node:crypto";
import mysql from "mysql2/promise";
import { databaseConfig } from "./env.mjs";

const argument = process.argv[2] ?? "";
const separator = argument.indexOf(":");
const email = argument.slice(0, separator).trim().toLowerCase();
const password = argument.slice(separator + 1);
if (separator < 1 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[\x21-\x7e]+$/.test(email) || email.length > 254 || password.length < 12 || password.length > 512) {
  console.error("Kullanım: npx create-admin 'email:password'\nGeçerli bir e-posta ve en az 12 karakterlik bir şifre girin.");
  process.exitCode = 1;
} else {
  let connection;
  try {
    const salt = randomBytes(16).toString("hex");
    const hash = `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
    connection = await mysql.createConnection(databaseConfig());
    await connection.execute("INSERT INTO admins (email, password_hash) VALUES (?, ?)", [email, hash]);
    console.log(`Yönetici oluşturuldu: ${email}`);
  } catch (error) {
    console.error(error.code === "ER_DUP_ENTRY" ? "Bu e-posta ile bir yönetici zaten var. Mevcut hesap değiştirilmedi." : "Yönetici oluşturulamadı. MySQL bağlantısını ve npm run db:migrate adımını kontrol edin.");
    process.exitCode = 1;
  } finally { await connection?.end(); }
}
