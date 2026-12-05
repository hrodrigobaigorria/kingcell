import { supabaseAdmin } from '@/lib/supabase/server';

export async function saveRequest(
  type: string,
  data: { name?: string; contact?: string; order_ref?: string; message?: string },
): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const { error } = await sb.from('store_requests').insert({
    type: String(type).slice(0, 40),
    name: String(data.name || '').slice(0, 120),
    contact: String(data.contact || '').slice(0, 160),
    order_ref: String(data.order_ref || '').slice(0, 120),
    message: String(data.message || '').slice(0, 2000),
  });
  return !error;
}
