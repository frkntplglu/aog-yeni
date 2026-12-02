export type OrderStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderItem = { slug: string; title: string; duration: string; unitPriceKurus: number; quantity: number };
export type PublicOrder = {
  id: string;
  date: string;
  product: string;
  duration: string;
  amount: number;
  status: OrderStatus;
  items: OrderItem[];
  testMode: boolean;
};
export type AdminOrder = PublicOrder & { customer: string; email: string; phone: string; address: string; collectedAmount: number | null; paidAt: string | null; failureReason: string | null };

export const statuses: Record<OrderStatus, string> = {
  paid: "Ödendi", pending: "Ödeme bekleniyor", failed: "Başarısız", refunded: "İade edildi",
};
export const money = (amount: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 2 }).format(amount);
export const dateLabel = (value: string) => new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short", year: "numeric", timeZone: "Europe/Istanbul" }).format(new Date(value));
