import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { generateOpportunities, clearOpportunities } from '@/lib/import/opportunities';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const dolar = Number(b?.dolar) || 0;
  const res = await generateOpportunities(String(b?.niche || ''), dolar > 0 ? dolar : undefined);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ opportunities: res.opportunities });
}

export async function DELETE() {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const ok = await clearOpportunities();
  if (!ok) return NextResponse.json({ error: 'No se pudo limpiar' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
