import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { setOrderStatus } from '@/lib/admin/orders';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'id invalido' }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const ok = await setOrderStatus(id, String(b?.status || ''));
  if (!ok) return NextResponse.json({ error: 'No se pudo actualizar' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
