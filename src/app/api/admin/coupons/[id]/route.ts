import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { updateCoupon, deleteCoupon } from '@/lib/admin/coupons';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'id invalido' }, { status: 400 });
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const ok = await updateCoupon(id, b);
  if (!ok) return NextResponse.json({ error: 'No se pudo actualizar' }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'id invalido' }, { status: 400 });
  const ok = await deleteCoupon(id);
  if (!ok) return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
