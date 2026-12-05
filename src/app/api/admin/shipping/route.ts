import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { saveShippingConfig } from '@/lib/shipping/store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const ok = await saveShippingConfig(b);
  if (!ok) return NextResponse.json({ error: 'No se pudo guardar' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
