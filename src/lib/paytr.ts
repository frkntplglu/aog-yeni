import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * PayTR iFrame API.
 *
 * Field names and signature formulas follow https://dev.paytr.com/iframe-api.
 *
 * Env:
 *   PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY, PAYTR_MERCHANT_SALT  (merchant panel)
 *   PAYTR_TEST_MODE   "1" while testing, "0" in production (default "1")
 *   SITE_URL          public origin used for ok/fail redirects (e.g. https://cleaneatstayfit.com)
 */

const TOKEN_URL = "https://www.paytr.com/odeme/api/get-token";
export const IFRAME_URL = "https://www.paytr.com/odeme/guvenli/";

function config() {
  const merchantId = process.env.PAYTR_MERCHANT_ID;
  const merchantKey = process.env.PAYTR_MERCHANT_KEY;
  const merchantSalt = process.env.PAYTR_MERCHANT_SALT;
  if (!merchantId || !merchantKey || !merchantSalt) return null;
  return {
    merchantId,
    merchantKey,
    merchantSalt,
    testMode: process.env.PAYTR_TEST_MODE === "0" ? "0" : "1",
  };
}

export const isConfigured = () => config() !== null;
export const isTestMode = () => process.env.PAYTR_TEST_MODE !== "0";

const hmac = (data: string, key: string) =>
  createHmac("sha256", key).update(data).digest("base64");

export type BasketItem = { name: string; price: number; quantity: number };

export type TokenRequest = {
  merchantOid: string;
  userIp: string;
  email: string;
  /** Total in TL (e.g. 2900.5) */
  amount: number;
  basket: BasketItem[];
  userName: string;
  userAddress: string;
  userPhone: string;
  okUrl: string;
  failUrl: string;
};

export type TokenResult = { ok: true; token: string } | { ok: false; reason: string };

export async function getIframeToken(req: TokenRequest): Promise<TokenResult> {
  const cfg = config();
  if (!cfg) return { ok: false, reason: "PayTR yapılandırılmamış." };

  const paymentAmount = String(Math.round(req.amount * 100)); // kuruş
  const userBasket = Buffer.from(
    JSON.stringify(req.basket.map((b) => [b.name, b.price.toFixed(2), b.quantity])),
  ).toString("base64");
  const noInstallment = "0";
  const maxInstallment = "0";
  const currency = "TL";

  const hashStr =
    cfg.merchantId +
    req.userIp +
    req.merchantOid +
    req.email +
    paymentAmount +
    userBasket +
    noInstallment +
    maxInstallment +
    currency +
    cfg.testMode;
  const paytrToken = hmac(hashStr + cfg.merchantSalt, cfg.merchantKey);

  const body = new URLSearchParams({
    merchant_id: cfg.merchantId,
    user_ip: req.userIp,
    merchant_oid: req.merchantOid,
    email: req.email,
    payment_amount: paymentAmount,
    paytr_token: paytrToken,
    user_basket: userBasket,
    debug_on: cfg.testMode,
    no_installment: noInstallment,
    max_installment: maxInstallment,
    user_name: req.userName,
    user_address: req.userAddress,
    user_phone: req.userPhone,
    merchant_ok_url: req.okUrl,
    merchant_fail_url: req.failUrl,
    timeout_limit: "30",
    currency,
    test_mode: cfg.testMode,
    lang: "tr",
  });

  try {
    const res = await fetch(TOKEN_URL, { method: "POST", body, signal: AbortSignal.timeout(15000) });
    const json = (await res.json()) as { status?: string; token?: string; reason?: string };
    if (json.status === "success" && json.token) return { ok: true, token: json.token };
    return { ok: false, reason: json.reason ?? `PayTR yanıtı: HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, reason: `PayTR'a ulaşılamadı: ${(err as Error).message}` };
  }
}

export type Notification = {
  merchantOid: string;
  status: string;
  totalAmount: string;
  failedReasonCode?: string;
  failedReasonMsg?: string;
  testMode?: string;
};

/** Verifies a callback (Bildirim URL) POST. Returns null if the hash is invalid. */
export function verifyNotification(form: FormData): Notification | null {
  const cfg = config();
  if (!cfg) return null;
  const get = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" ? v : "";
  };
  const merchantOid = get("merchant_oid");
  const status = get("status");
  const totalAmount = get("total_amount");
  const hash = get("hash");

  const expected = hmac(merchantOid + cfg.merchantSalt + status + totalAmount, cfg.merchantKey);
  const a = Buffer.from(hash);
  const b = Buffer.from(expected);
  if (!hash || a.length !== b.length || !timingSafeEqual(a, b) || !/^[a-zA-Z0-9]{1,64}$/.test(merchantOid) || !["success", "failed"].includes(status) || !/^\d{1,15}$/.test(totalAmount)) return null;

  return {
    merchantOid,
    status,
    totalAmount,
    failedReasonCode: get("failed_reason_code") || undefined,
    failedReasonMsg: get("failed_reason_msg") || undefined,
    testMode: get("test_mode") || undefined,
  };
}
