import { formatPrice } from "@/data/site";

export function OrderSummary({
  total,
  count,
  children,
}: {
  total: number;
  count: number;
  children?: React.ReactNode;
}) {
  return (
    <div className="border border-white/10 bg-ink-2 p-6 md:p-8">
      <h2 className="font-display text-3xl font-black italic text-white">Sipariş özeti</h2>
      <dl className="mt-6 space-y-3 text-white/80">
        <div className="flex justify-between">
          <dt>Ürünler ({count})</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
        <div className="flex justify-between text-sm text-mist">
          <dt>KDV</dt>
          <dd>Dahil</dd>
        </div>
      </dl>
      <div className="mt-6 flex items-end justify-between border-t border-white/10 pt-6">
        <span className="font-display text-xl font-semibold tracking-wider text-mist">TOPLAM</span>
        <span className="font-display text-5xl font-black text-volt">{formatPrice(total)}</span>
      </div>
      {children}
    </div>
  );
}
