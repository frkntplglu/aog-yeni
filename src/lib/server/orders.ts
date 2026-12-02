import "server-only";
import { randomBytes } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { db } from "./db";
import type { AdminOrder, OrderItem, OrderStatus, PublicOrder } from "@/lib/orders/types";
import type { Notification } from "@/lib/paytr";

interface OrderRow extends RowDataPacket {
  merchant_oid: string; tracking_code: string; customer_name: string; email: string; phone: string; address: string;
  items: OrderItem[] | string; amount_kurus: number | string; status: OrderStatus; test_mode: number;
  created_at: string; paid_at: string | null; failure_reason: string | null; payment_total_kurus: number | string | null;
}

const isoDate = (value: string) => new Date(value.replace(" ", "T") + "Z").toISOString();
function publicOrder(row: OrderRow): PublicOrder {
  const items: OrderItem[] = typeof row.items === "string" ? JSON.parse(row.items) : row.items;
  return { id: row.tracking_code, date: isoDate(row.created_at), product: items.length === 1 ? items[0].title : `${items.length} eğitim paketi`,
    duration: items.length === 1 ? items[0].duration : "Çoklu paket", amount: Number(row.amount_kurus) / 100,
    status: row.status, items, testMode: Boolean(row.test_mode) };
}

export async function createOrder(input: { name: string; email: string; phone: string; address: string; items: OrderItem[]; testMode: boolean }) {
  const merchantOid = `AOG${randomBytes(16).toString("hex").toUpperCase()}`;
  const trackingCode = `AOG-${randomBytes(16).toString("hex").toUpperCase()}`;
  const amountKurus = input.items.reduce((sum, item) => sum + item.unitPriceKurus * item.quantity, 0);
  if (!Number.isSafeInteger(amountKurus) || amountKurus <= 0) throw new Error("Geçersiz sipariş tutarı.");
  await db().execute(
    "INSERT INTO orders (merchant_oid, tracking_code, customer_name, email, phone, address, items, amount_kurus, test_mode) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [merchantOid, trackingCode, input.name, input.email, input.phone, input.address, JSON.stringify(input.items), amountKurus, input.testMode],
  );
  return { merchantOid, trackingCode, amountKurus };
}

export async function findPublicOrder(code: string): Promise<PublicOrder | null> {
  // Deliberately do not select any personal information for the unauthenticated endpoint.
  const [rows] = await db().execute<OrderRow[]>("SELECT tracking_code, items, amount_kurus, status, test_mode, created_at FROM orders WHERE tracking_code = ?", [code]);
  return rows[0] ? publicOrder(rows[0]) : null;
}

export async function listAdminOrders(): Promise<AdminOrder[]> {
  const [rows] = await db().query<OrderRow[]>("SELECT * FROM orders ORDER BY created_at DESC");
  return rows.map(row => ({ ...publicOrder(row), customer: row.customer_name, email: row.email, phone: row.phone, address: row.address,
    collectedAmount: row.payment_total_kurus == null ? null : Number(row.payment_total_kurus) / 100,
    paidAt: row.paid_at ? isoDate(row.paid_at) : null, failureReason: row.failure_reason }));
}

export async function markTokenFailure(merchantOid: string) {
  await db().execute("UPDATE orders SET status = 'failed', failure_reason = 'Ödeme oturumu başlatılamadı.' WHERE merchant_oid = ? AND status = 'pending'", [merchantOid]);
}

export async function applyPaymentNotification(notification: Notification): Promise<"updated" | "duplicate"> {
  const connection = await db().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<OrderRow[]>("SELECT * FROM orders WHERE merchant_oid = ? FOR UPDATE", [notification.merchantOid]);
    const order = rows[0];
    if (!order) throw new Error("Bildirim için sipariş bulunamadı.");
    if (notification.status !== "success" && notification.status !== "failed") throw new Error("Geçersiz ödeme durumu.");
    const amount = Number(notification.totalAmount);
    if (!/^\d+$/.test(notification.totalAmount) || !Number.isSafeInteger(amount) || (notification.status === "success" && amount < Number(order.amount_kurus))) throw new Error("Ödeme tutarı uyuşmuyor.");
    if (Boolean(order.test_mode) !== (notification.testMode === "1")) throw new Error("Ödeme test modu uyuşmuyor.");
    // Terminal states are immutable: retries and out-of-order callbacks cannot undo a payment.
    if (order.status !== "pending") {
      await connection.commit();
      return "duplicate";
    }
    await connection.execute(
      "UPDATE orders SET status = ?, payment_total_kurus = ?, paid_at = IF(? = 'paid', UTC_TIMESTAMP(3), NULL), failure_reason = ? WHERE merchant_oid = ?",
      [notification.status === "success" ? "paid" : "failed", amount, notification.status === "success" ? "paid" : "failed",
        notification.status === "failed" ? (notification.failedReasonMsg ?? "Ödeme tamamlanamadı.").slice(0, 500) : null, notification.merchantOid],
    );
    await connection.commit();
    return "updated";
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
