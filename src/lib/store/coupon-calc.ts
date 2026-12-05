// Cálculo de descuento de cupón. Puro, compartido entre el carrito (cliente) y el checkout (server).

export type Coupon = {
  code: string;
  kind: 'percent' | 'fixed';
  value: number;
  min_amount: number;
  category: string; // '' = toda la compra
};

type Line = { product: { category: string; price: number }; qty: number };

export function computeDiscount(c: Coupon, subtotal: number, lines: Line[]): number {
  if (subtotal < (c.min_amount || 0)) return 0;
  const base = c.category
    ? lines.filter((l) => l.product.category === c.category).reduce((a, l) => a + l.product.price * l.qty, 0)
    : subtotal;
  if (base <= 0) return 0;
  const d = c.kind === 'percent' ? base * (c.value / 100) : Math.min(c.value, base);
  return Math.round(Math.max(0, Math.min(d, subtotal)));
}
