import { supabaseAdmin } from '@/lib/supabase/server';
import { validateCoupon, incrementCouponUse } from './coupons';
import { computeDiscount } from './coupon-calc';

export type CheckoutInput = {
  items: { id: number; qty: number }[];
  couponCode?: string;
  payment: string; // whatsapp | transferencia | mercadopago
  shippingMethod: string; // retiro | envio
  customer: { name: string; email: string; phone: string };
  shipping: { street?: string; city?: string; province?: string; zip?: string; notes?: string };
  userId?: string | null;
};

export type OrderLine = { product: { id: number; name: string; price: number; category: string }; qty: number };
export type CreatedOrder = {
  id: number;
  subtotal: number;
  discount: number;
  shippingCost: number;
  total: number;
  payment: string;
  couponCode: string;
  lines: OrderLine[];
};

const PAYMENTS = ['whatsapp', 'transferencia', 'mercadopago'];

export async function createOrder(
  inp: CheckoutInput,
): Promise<{ ok: boolean; order?: CreatedOrder; error?: string }> {
  const sb = supabaseAdmin();
  if (!sb) return { ok: false, error: 'No disponible' };

  const items = (inp.items || []).filter((i) => i?.id && i?.qty > 0).slice(0, 100);
  if (!items.length) return { ok: false, error: 'Tu carrito está vacío' };

  // Precios autoritativos desde la DB (no se confía en el cliente).
  const ids = items.map((i) => Number(i.id));
  const { data: prods } = await sb.from('products').select('id,name,price,category,active').in('id', ids);
  const byId = new Map((prods || []).map((p) => [Number(p.id), p]));
  const lines: OrderLine[] = [];
  for (const it of items) {
    const p = byId.get(Number(it.id));
    if (!p || !p.active) continue;
    const qty = Math.min(99, Math.max(1, Math.floor(it.qty)));
    lines.push({ product: { id: Number(p.id), name: p.name, price: Number(p.price), category: p.category || '' }, qty });
  }
  if (!lines.length) return { ok: false, error: 'Los productos ya no están disponibles' };

  const subtotal = lines.reduce((a, l) => a + l.product.price * l.qty, 0);

  // Cupón: se re-valida en el server (autoritativo).
  let discount = 0;
  let couponCode = '';
  if (inp.couponCode) {
    const cr = await validateCoupon(inp.couponCode);
    if (cr.ok && cr.coupon) {
      discount = computeDiscount(cr.coupon, subtotal, lines);
      if (discount > 0) couponCode = cr.coupon.code;
    }
  }

  const shippingMethod = inp.shippingMethod === 'envio' ? 'envio' : 'retiro';
  const shippingCost = shippingMethod === 'envio' ? Number(process.env.SHIPPING_FLAT_COST || 0) : 0;
  const total = Math.max(0, subtotal - discount) + shippingCost;
  const payment = PAYMENTS.includes(inp.payment) ? inp.payment : 'whatsapp';

  const { data: order, error } = await sb
    .from('orders')
    .insert({
      user_id: inp.userId || null,
      status: 'pendiente',
      payment_method: payment,
      subtotal,
      discount,
      shipping_cost: shippingCost,
      total,
      coupon_code: couponCode,
      customer_name: String(inp.customer?.name || '').slice(0, 120),
      customer_email: String(inp.customer?.email || '').slice(0, 160),
      customer_phone: String(inp.customer?.phone || '').slice(0, 60),
      shipping: {
        method: shippingMethod,
        street: String(inp.shipping?.street || '').slice(0, 200),
        city: String(inp.shipping?.city || '').slice(0, 120),
        province: String(inp.shipping?.province || '').slice(0, 120),
        zip: String(inp.shipping?.zip || '').slice(0, 20),
        notes: String(inp.shipping?.notes || '').slice(0, 400),
      },
    })
    .select('id')
    .single();
  if (error || !order) return { ok: false, error: 'No se pudo crear el pedido' };

  const rows = lines.map((l) => ({
    order_id: order.id,
    product_id: l.product.id,
    name: l.product.name,
    price: l.product.price,
    qty: l.qty,
  }));
  await sb.from('order_items').insert(rows);
  if (couponCode) incrementCouponUse(couponCode).catch(() => {});

  return { ok: true, order: { id: order.id, subtotal, discount, shippingCost, total, payment, couponCode, lines } };
}

// Actualiza el pedido según el pago de Mercado Pago (lo llama el webhook). Idempotente.
export async function applyMpPayment(orderId: number, mpStatus: string, mpPaymentId: string): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  // approved -> pagado; rejected/cancelled -> rechazado; resto -> pendiente.
  const payment_status = mpStatus === 'approved' ? 'aprobado' : ['rejected', 'cancelled'].includes(mpStatus) ? 'rechazado' : 'pendiente';
  const patch: Record<string, unknown> = { payment_status, mp_payment_id: mpPaymentId };
  if (mpStatus === 'approved') patch.status = 'pagado';
  const { error } = await sb.from('orders').update(patch).eq('id', orderId);
  return !error;
}
