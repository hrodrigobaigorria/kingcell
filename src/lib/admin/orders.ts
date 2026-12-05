import { supabaseAdmin } from '@/lib/supabase/server';

export type AdminOrderItem = { id: number; name: string; price: number; qty: number };
export type AdminOrder = {
  id: number;
  status: string;
  payment_method: string;
  payment_status: string;
  subtotal: number;
  discount: number;
  shipping_cost: number;
  total: number;
  coupon_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping: Record<string, unknown>;
  created_at: string;
  items: AdminOrderItem[];
};

export const ORDER_STATUSES = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];

export async function getAllOrders(limit = 200): Promise<AdminOrder[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data: orders } = await sb.from('orders').select('*').order('created_at', { ascending: false }).limit(limit);
  if (!orders?.length) return [];

  const ids = orders.map((o) => o.id);
  const { data: items } = await sb.from('order_items').select('*').in('order_id', ids);
  const byOrder = new Map<number, AdminOrderItem[]>();
  for (const it of items || []) {
    const a = byOrder.get(it.order_id) || [];
    a.push({ id: Number(it.id), name: it.name, price: Number(it.price), qty: Number(it.qty) });
    byOrder.set(it.order_id, a);
  }
  return orders.map((o) => ({
    ...o,
    subtotal: Number(o.subtotal),
    discount: Number(o.discount),
    shipping_cost: Number(o.shipping_cost),
    total: Number(o.total),
    shipping: o.shipping || {},
    items: byOrder.get(o.id) || [],
  }));
}

export async function setOrderStatus(id: number, status: string): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb || !ORDER_STATUSES.includes(status)) return false;
  const { error } = await sb.from('orders').update({ status }).eq('id', id);
  return !error;
}
