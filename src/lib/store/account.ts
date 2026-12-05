import { supabaseAdmin } from '@/lib/supabase/server';
import { mapRow } from '@/lib/products';
import type { Product } from '@/lib/types';

export type OrderItem = { id: number; name: string; price: number; qty: number };
export type UserOrder = {
  id: number;
  status: string;
  payment_method: string;
  total: number;
  created_at: string;
  items: OrderItem[];
};

// Pedidos del usuario (service-role, SIEMPRE scopeado al user.id ya verificado).
export async function getUserOrders(userId: string): Promise<UserOrder[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data: orders } = await sb
    .from('orders')
    .select('id,status,payment_method,total,created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);
  if (!orders?.length) return [];

  const ids = orders.map((o) => o.id);
  const { data: items } = await sb.from('order_items').select('*').in('order_id', ids);
  const byOrder = new Map<number, OrderItem[]>();
  for (const it of items || []) {
    const arr = byOrder.get(it.order_id) || [];
    arr.push({ id: Number(it.id), name: it.name, price: Number(it.price), qty: Number(it.qty) });
    byOrder.set(it.order_id, arr);
  }
  return orders.map((o) => ({ ...o, total: Number(o.total), items: byOrder.get(o.id) || [] }));
}

export async function getUserFavorites(userId: string): Promise<Product[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data: favs } = await sb.from('favorites').select('product_id').eq('user_id', userId);
  const ids = (favs || []).map((f) => f.product_id);
  if (!ids.length) return [];
  const { data: prods } = await sb.from('products').select('*').in('id', ids).eq('active', true);
  return (prods || []).map(mapRow);
}

export async function getFavoriteIds(userId: string): Promise<number[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data } = await sb.from('favorites').select('product_id').eq('user_id', userId);
  return (data || []).map((f) => Number(f.product_id));
}

// Toggle de favorito. Devuelve el estado final (true = quedó marcado).
export async function toggleFavorite(userId: string, productId: number): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const { data } = await sb
    .from('favorites')
    .select('product_id')
    .eq('user_id', userId)
    .eq('product_id', productId)
    .maybeSingle();
  if (data) {
    await sb.from('favorites').delete().eq('user_id', userId).eq('product_id', productId);
    return false;
  }
  await sb.from('favorites').insert({ user_id: userId, product_id: productId });
  return true;
}
