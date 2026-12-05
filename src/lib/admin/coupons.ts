import { supabaseAdmin } from '@/lib/supabase/server';

export type AdminCoupon = {
  id: number;
  code: string;
  kind: string;
  value: number;
  min_amount: number;
  category: string;
  active: boolean;
  max_uses: number;
  uses: number;
  expires_at: string | null;
  created_at: string;
};

type CouponInput = {
  code: string;
  kind: string;
  value: number;
  min_amount: number;
  category: string;
  active: boolean;
  max_uses: number;
  expires_at: string | null;
};

function cleanInput(b: Record<string, unknown>): CouponInput {
  return {
    code: String(b.code || '').trim().toUpperCase().slice(0, 40),
    kind: b.kind === 'fixed' ? 'fixed' : 'percent',
    value: Math.max(0, Number(b.value) || 0),
    min_amount: Math.max(0, Number(b.min_amount) || 0),
    category: String(b.category || '').slice(0, 40),
    active: b.active !== false,
    max_uses: Math.max(0, Math.floor(Number(b.max_uses) || 0)),
    expires_at: b.expires_at ? String(b.expires_at) : null,
  };
}

export async function listCoupons(): Promise<AdminCoupon[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data } = await sb.from('coupons').select('*').order('created_at', { ascending: false });
  return (data || []).map((c) => ({
    ...c,
    value: Number(c.value),
    min_amount: Number(c.min_amount),
    max_uses: Number(c.max_uses),
    uses: Number(c.uses),
  }));
}

export async function createCoupon(b: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  const sb = supabaseAdmin();
  if (!sb) return { ok: false, error: 'Base de datos no disponible' };
  const c = cleanInput(b);
  if (!c.code) return { ok: false, error: 'Falta el código' };
  if (c.value <= 0) return { ok: false, error: 'El valor debe ser mayor a 0' };
  const { error } = await sb.from('coupons').insert(c);
  if (error) return { ok: false, error: error.code === '23505' ? 'Ya existe un cupón con ese código' : 'No se pudo crear' };
  return { ok: true };
}

// Update parcial (ej. togglear active) o completo.
export async function updateCoupon(id: number, b: Record<string, unknown>): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const patch: Record<string, unknown> = {};
  if ('active' in b) patch.active = !!b.active;
  if ('kind' in b) patch.kind = b.kind === 'fixed' ? 'fixed' : 'percent';
  if ('value' in b) patch.value = Math.max(0, Number(b.value) || 0);
  if ('min_amount' in b) patch.min_amount = Math.max(0, Number(b.min_amount) || 0);
  if ('category' in b) patch.category = String(b.category || '').slice(0, 40);
  if ('max_uses' in b) patch.max_uses = Math.max(0, Math.floor(Number(b.max_uses) || 0));
  if ('expires_at' in b) patch.expires_at = b.expires_at ? String(b.expires_at) : null;
  if (!Object.keys(patch).length) return false;
  const { error } = await sb.from('coupons').update(patch).eq('id', id);
  return !error;
}

export async function deleteCoupon(id: number): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const { error } = await sb.from('coupons').delete().eq('id', id);
  return !error;
}
