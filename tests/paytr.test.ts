import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { verifyNotification } from "../src/lib/paytr";
import { validateProduct } from "../src/lib/products/types";

process.env.PAYTR_MERCHANT_ID = "test-merchant";
process.env.PAYTR_MERCHANT_KEY = "test-key";
process.env.PAYTR_MERCHANT_SALT = "test-salt";

function signed(status = "success", amount = "19999", id = "AOGTEST123") {
  const form = new FormData();
  form.set("merchant_oid", id); form.set("status", status); form.set("total_amount", amount);
  form.set("hash", createHmac("sha256", "test-key").update(id + "test-salt" + status + amount).digest("base64"));
  return form;
}
test("PayTR accepts authentic success/failure and rejects tampering", () => {
  assert.equal(verifyNotification(signed())?.totalAmount, "19999");
  assert.equal(verifyNotification(signed("failed", "0"))?.status, "failed");
  const form = signed(); form.set("total_amount", "1"); assert.equal(verifyNotification(form), null);
  assert.equal(verifyNotification(signed("unknown")), null);
  assert.equal(verifyNotification(signed("success", "1e4")), null);
  assert.equal(verifyNotification(signed("success", "19999", "invalid-id")), null);
});

const product = { slug: "test-package", title: "Test paketi", group: "Tekil", category: "Fitness", price: 199.99, duration: "6 Hafta", image: "/images/products/test.jpg", features: ["Antrenman"], active: true, featured: false, sortOrder: 0 };
test("Product validation rejects invalid money, asset paths and publication flags", () => {
  assert.equal(validateProduct(product).price, 199.99);
  for (const invalid of [{ price: -1 }, { price: 1.001 }, { price: NaN }, { oldPrice: 100 }, { image: "/images/../secret.jpg" }, { image: "https://example.com/a.jpg" }, { slug: "Test Package" }, { active: "true" }, { sortOrder: -1 }, { features: [null] }]) assert.throws(() => validateProduct({ ...product, ...invalid }));
});
