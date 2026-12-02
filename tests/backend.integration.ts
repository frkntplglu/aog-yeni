import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "../src/lib/server/db";
import { createOrder, findPublicOrder, listAdminOrders } from "../src/lib/server/orders";
import { getProduct, listProducts, saveProduct } from "../src/lib/server/products";
import { verifyAdminCredentials } from "../src/lib/server/admin-auth";
import { POST as checkout } from "../src/app/api/odeme/route";
import { POST as notify } from "../src/app/api/paytr/bildirim/route";
import { POST as track } from "../src/app/api/siparis-takip/route";
import type { ManagedProduct } from "../src/lib/products/types";

const run = promisify(execFile);
Object.assign(process.env, { MYSQL_HOST: process.env.TEST_MYSQL_HOST ?? "127.0.0.1", MYSQL_PORT: process.env.TEST_MYSQL_PORT ?? "3308", MYSQL_DATABASE: process.env.TEST_MYSQL_DATABASE ?? "aog_test", MYSQL_USER: process.env.TEST_MYSQL_USER ?? "aog_test", MYSQL_PASSWORD: process.env.TEST_MYSQL_PASSWORD ?? "aog-test-only", MYSQL_SSL: "false", SITE_URL: "http://localhost:3187", PAYTR_MERCHANT_ID: "test", PAYTR_MERCHANT_KEY: "integration-key", PAYTR_MERCHANT_SALT: "integration-salt", PAYTR_TEST_MODE: "1" });
assert.match(process.env.MYSQL_DATABASE!, /_test$/, "Integration tests require a separate database ending in _test");
const origin = process.env.SITE_URL!;
const suffix = randomBytes(6).toString("hex");
const email = `integration-${suffix}@example.com`;
const password = "Integration-only:password-123";
const records: string[] = [];
const productSlugs: string[] = [];
const request = (path: string, body: unknown, ip = "198.51.100.42") => new Request(`${origin}${path}`, { method: "POST", headers: { origin, "Content-Type": "application/json", "x-forwarded-for": ip }, body: JSON.stringify(body) });
function callback(merchantOid: string, status = "success", total = "19999", testMode = "1") {
  const form = new URLSearchParams({ merchant_oid: merchantOid, status, total_amount: total, test_mode: testMode, hash: createHmac("sha256", process.env.PAYTR_MERCHANT_KEY!).update(merchantOid + process.env.PAYTR_MERCHANT_SALT + status + total).digest("base64") });
  return new Request(`${origin}/api/paytr/bildirim`, { method: "POST", body: form });
}

test("MySQL orders, products, payment callbacks and admin access", { timeout: 90000 }, async t => {
  await run(process.execPath, ["scripts/migrate.mjs"], { env: process.env });
  const originalFetch = globalThis.fetch;
  let server: ReturnType<typeof spawn> | undefined;
  try {
    await t.test("migrations seed products once and do not overwrite edits", async () => {
      assert.ok((await listProducts()).length >= 12);
      await run(process.execPath, ["scripts/migrate.mjs"], { env: process.env });
      const image = (await listProducts())[0].image;
      const value: ManagedProduct = { slug: `integration-${suffix}`, title: "Integration package", group: "Tekil", category: "Fitness", price: 199.99, image, duration: "6 Hafta", features: ["Test özelliği"], featured: false, active: true, sortOrder: 9999 };
      await saveProduct(value, false); productSlugs.push(value.slug);
      assert.equal((await getProduct(value.slug))?.price, 199.99);
      await run(process.execPath, ["scripts/migrate.mjs"], { env: process.env });
      assert.equal((await getProduct(value.slug))?.price, 199.99);
    });
    let code = "", merchantOid = "";
    const body = { slugs: [productSlugs[0]], name: "Integration Customer", email, phone: "05551234567", address: "Integration test address", expectedTotalKurus: 19999 };
    await t.test("checkout persists before requesting a PayTR token, ignores client prices", async () => {
      globalThis.fetch = async (input, options) => {
        assert.equal(String(input), "https://www.paytr.com/odeme/api/get-token");
        const form = options?.body as URLSearchParams;
        merchantOid = form.get("merchant_oid")!;
        const [rows] = await db().execute<RowDataPacket[]>("SELECT status, amount_kurus FROM orders WHERE merchant_oid = ?", [merchantOid]);
        assert.equal(rows[0].status, "pending"); assert.equal(Number(rows[0].amount_kurus), 19999);
        assert.equal(form.get("payment_amount"), "19999");
        return Response.json({ status: "success", token: "fake-iframe-token" });
      };
      const response = await checkout(request("/api/odeme", { ...body, price: 1 }));
      assert.equal(response.status, 200);
      const json = await response.json(); code = json.trackingCode; records.push(merchantOid);
      assert.match(code, /^AOG-[A-F0-9]{32}$/);
      assert.notEqual(code.replace("-", ""), merchantOid);
      assert.equal((await findPublicOrder(code))?.amount, 199.99);
      globalThis.fetch = originalFetch;
    });
    await t.test("catalog edits cannot rewrite old orders and stale prices are rejected", async () => {
      const value = (await listProducts(true)).find(p => p.slug === productSlugs[0])!;
      await saveProduct({ ...value, price: 250, title: "Changed package" }, true);
      assert.equal((await findPublicOrder(code))?.amount, 199.99);
      assert.equal((await findPublicOrder(code))?.items[0].title, "Integration package");
      assert.equal((await checkout(request("/api/odeme", body))).status, 409);
      await saveProduct({ ...value, active: false }, true);
      assert.equal(await getProduct(value.slug), undefined);
      assert.equal((await checkout(request("/api/odeme", body))).status, 400);
      await saveProduct(value, true);
    });
    await t.test("invalid callback signatures, amounts and environments are never acknowledged", async () => {
      const invalid = new URLSearchParams({ merchant_oid: merchantOid, hash: "wrong" });
      assert.equal((await notify(new Request(`${origin}/api/paytr/bildirim`, { method: "POST", body: invalid }))).status, 400);
      assert.equal((await notify(callback(merchantOid, "success", "1"))).status, 503);
      assert.equal((await notify(callback(merchantOid, "success", "19999", "0"))).status, 503);
      assert.equal((await notify(callback("AOGUNKNOWN"))).status, 503);
      assert.equal((await findPublicOrder(code))?.status, "pending");
    });
    await t.test("concurrent callbacks are idempotent and cannot undo a confirmed payment", async () => {
      const responses = await Promise.all([notify(callback(merchantOid)), notify(callback(merchantOid))]);
      for (const response of responses) assert.equal(await response.text(), "OK");
      const first = (await listAdminOrders()).find(order => order.id === code)!;
      assert.equal(first.status, "paid"); assert.ok(first.paidAt);
      assert.equal(await (await notify(callback(merchantOid, "failed", "0"))).text(), "OK");
      assert.equal((await findPublicOrder(code))?.status, "paid");
      assert.equal((await listAdminOrders()).find(order => order.id === code)?.paidAt, first.paidAt);
    });
    await t.test("public tracking exposes only one order and no customer fields", async () => {
      const response = await track(request("/api/siparis-takip", { code: ` #${code.toLowerCase()} ` }));
      assert.equal(response.status, 200); assert.match(response.headers.get("Cache-Control")!, /no-store/);
      const json = await response.json(); assert.equal(json.order.id, code);
      for (const key of ["customer", "email", "phone", "address", "merchantOid", "failureReason"]) assert.equal(key in json.order, false);
      assert.equal(JSON.stringify(json).includes(email), false);
      assert.equal((await track(request("/api/siparis-takip", { code: "' OR 1=1 --" }))).status, 404);
      assert.equal((await track(new Request(`${origin}/api/siparis-takip`, { method: "POST", headers: { origin: "https://other.example" }, body: "{}" }))).status, 403);
    });
    await t.test("failed payments and token failures remain trackable", async () => {
      const item = (await findPublicOrder(code))!.items;
      const failed = await createOrder({ ...body, items: item, testMode: true }); records.push(failed.merchantOid);
      assert.equal(await (await notify(callback(failed.merchantOid, "failed", "0"))).text(), "OK");
      assert.equal((await findPublicOrder(failed.trackingCode))?.status, "failed");
      globalThis.fetch = async () => Response.json({ status: "failed", reason: "fixture failure" });
      const response = await checkout(request("/api/odeme", body));
      assert.equal(response.status, 502);
      const json = await response.json(); assert.equal((await findPublicOrder(json.trackingCode))?.status, "failed");
      const [rows] = await db().execute<RowDataPacket[]>("SELECT merchant_oid FROM orders WHERE tracking_code = ?", [json.trackingCode]); records.push(rows[0].merchant_oid);
      globalThis.fetch = originalFetch;
    });
    await t.test("tracking rate limit is enforced in MySQL", async () => {
      for (let i = 0; i < 30; i++) assert.equal((await track(request("/api/siparis-takip", { code }, `rate-${suffix}`))).status, 200);
      assert.equal((await track(request("/api/siparis-takip", { code }, `rate-${suffix}`))).status, 429);
    });
    await t.test("npx create-admin creates a hashed account and rejects duplicates", async () => {
      const created = await run("npx", ["--no-install", "create-admin", `${email}:${password}`], { env: process.env });
      assert.match(created.stdout, /Yönetici oluşturuldu/);
      await assert.rejects(run("npx", ["--no-install", "create-admin", `${email}:${password}`], { env: process.env }));
      assert.ok(await verifyAdminCredentials(email.toUpperCase(), password));
      assert.equal(await verifyAdminCredentials(email, "wrong-password"), null);
      const [rows] = await db().execute<RowDataPacket[]>("SELECT password_hash FROM admins WHERE email = ?", [email]);
      assert.match(rows[0].password_hash, /^scrypt:/); assert.equal(rows[0].password_hash.includes(password), false);
    });
    await t.test("HTTP admin APIs require a revocable session and authorize product edits", { timeout: 30000 }, async () => {
      let log = "";
      if (!process.env.TEST_HTTP_BASE_URL) {
        server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--port", "3187", "--hostname", "127.0.0.1"], { env: process.env, stdio: ["ignore", "pipe", "pipe"] });
        server.stdout?.on("data", data => { log += data; }); server.stderr?.on("data", data => { log += data; });
      }
      const base = process.env.TEST_HTTP_BASE_URL ?? "http://127.0.0.1:3187";
      let ready = false;
      for (let i = 0; i < 100; i++) {
        if (server && server.exitCode !== null) throw new Error(log);
        try { if ((await originalFetch(`${base}/api/health`)).ok) { ready = true; break; } } catch { /* Wait for Next.js. */ }
        await delay(100);
      }
      assert.ok(ready, log);
      assert.equal((await originalFetch(`${base}/api/admin/siparisler`)).status, 401);
      assert.equal((await originalFetch(`${base}/api/admin/urunler`)).status, 401);
      const headers = { origin, "Content-Type": "application/json" };
      const login = await originalFetch(`${base}/api/admin/oturum`, { method: "POST", headers, body: JSON.stringify({ email, password }) });
      assert.equal(login.status, 200);
      const setCookie = login.headers.get("set-cookie")!; assert.match(setCookie, /HttpOnly/i); assert.match(setCookie, /SameSite=strict/i);
      const cookie = setCookie.split(";")[0];
      const list = await originalFetch(`${base}/api/admin/siparisler`, { headers: { cookie } });
      assert.equal(list.status, 200); assert.ok((await list.json()).orders.some((order: { id: string }) => order.id === code));
      const value = (await listProducts(true)).find(product => product.slug === productSlugs[0])!;
      const update = await originalFetch(`${base}/api/admin/urunler`, { method: "PUT", headers: { ...headers, cookie }, body: JSON.stringify({ ...value, price: 299.99 }) });
      assert.equal(update.status, 200);
      const catalog = await originalFetch(`${base}/api/urunler`); assert.equal((await catalog.json()).products.find((p: { slug: string }) => p.slug === value.slug).price, 299.99);
      assert.equal((await findPublicOrder(code))?.amount, 199.99);
      const crossOrigin = await originalFetch(`${base}/api/admin/urunler`, { method: "PUT", headers: { ...headers, origin: "https://other.example", cookie }, body: JSON.stringify(value) }); assert.equal(crossOrigin.status, 403);
      const logout = await originalFetch(`${base}/api/admin/oturum`, { method: "DELETE", headers: { origin, cookie } }); assert.equal(logout.status, 200);
      assert.equal((await originalFetch(`${base}/api/admin/siparisler`, { headers: { cookie } })).status, 401);
      const page = await originalFetch(`${base}/admin`); assert.equal((await page.text()).includes(email), false);
    });
  } finally {
    globalThis.fetch = originalFetch;
    server?.kill();
    for (const merchant of records) await db().execute("DELETE FROM orders WHERE merchant_oid = ?", [merchant]);
    for (const slug of productSlugs) await db().execute("DELETE FROM products WHERE slug = ?", [slug]);
    await db().execute("DELETE s FROM admin_sessions s JOIN admins a ON a.id = s.admin_id WHERE a.email = ?", [email]);
    await db().execute("DELETE FROM admins WHERE email = ?", [email]);
    await db().end();
  }
});
