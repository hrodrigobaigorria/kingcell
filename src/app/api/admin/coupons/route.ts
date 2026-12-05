import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { createCoupon } from '@/lib/admin/coupons';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const res = await createCoupon(b);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
