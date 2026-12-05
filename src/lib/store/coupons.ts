import { supabaseAdmin } from '@/lib/supabase/server';
import type { Coupon } from './coupon-calc';

export type CouponResult = { ok: boolean; coupon?: Coupon; message: string };

// Valida un cupón contra la DB (activo, no vencido, con usos disponibles).
export async function validateCoupon(code: string): Promise<CouponResult> {
  const sb = supabaseAdmin();
  if (!sb) return { ok: false, message: 'Cupones no disponibles' };
  const clean = code.trim().toUpperCase().slice(0, 40);
  if (!clean) return { ok: false, message: 'Ingresá un código' };

  const { data, error } = await sb.from('coupons').select('*').eq('code', clean).maybeSingle();
  if (error || !data) return { ok: false, message: 'Cupón inválido' };
  if (!data.active) return { ok: false, message: 'El cupón no está activo' };
  if (data.expires_at && new Date(data.expires_at).getTime() < Date.now())
    return { ok: false, message: 'El cupón venció' };
  if (data.max_uses > 0 && Number(data.uses) >= Number(data.max_uses))
    return { ok: false, message: 'El cupón alcanzó su límite de usos' };

  return {
    ok: true,
    message: 'Cupón aplicado',
    coupon: {
      code: data.code,
      kind: data.kind === 'fixed' ? 'fixed' : 'percent',
      value: Number(data.value) || 0,
      min_amount: Number(data.min_amount) || 0,
      category: data.category || '',
    },
  };
}

// Suma 1 uso (best-effort, al confirmar un pedido).
export async function incrementCouponUse(code: string): Promise<void> {
  const sb = supabaseAdmin();
  if (!sb) return;
  const clean = code.trim().toUpperCase().slice(0, 40);
  const { data } = await sb.from('coupons').select('uses').eq('code', clean).maybeSingle();
  if (data) await sb.from('coupons').update({ uses: Number(data.uses) + 1 }).eq('code', clean);
}
