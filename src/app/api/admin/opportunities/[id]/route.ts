import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { deleteOpportunity } from '@/lib/import/opportunities';

export const dynamic = 'force-dynamic';

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'id invalido' }, { status: 400 });
  const ok = await deleteOpportunity(id);
  if (!ok) return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 400 });
  return NextResponse.json({ ok: true });
}
