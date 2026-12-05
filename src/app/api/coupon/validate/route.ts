import { NextResponse } from 'next/server';
import { validateCoupon } from '@/lib/store/coupons';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const res = await validateCoupon(String(b?.code || ''));
  if (!res.ok) return NextResponse.json({ error: res.message }, { status: 400 });
  return NextResponse.json({ coupon: res.coupon });
}
