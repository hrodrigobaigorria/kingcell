import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { updateProduct, deleteProduct, parseProductInput } from '@/lib/admin/store';

export const dynamic = 'force-dynamic';

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'id invalido' }, { status: 400 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'body invalido' }, { status: 400 });
  const input = parseProductInput(body);
  if (!input.name) return NextResponse.json({ error: 'Falta el nombre' }, { status: 400 });
  const product = await updateProduct(id, input);
  if (!product) return NextResponse.json({ error: 'No se pudo actualizar' }, { status: 500 });
  return NextResponse.json({ product });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const id = Number(params.id);
  if (!id) return NextResponse.json({ error: 'id invalido' }, { status: 400 });
  const ok = await deleteProduct(id);
  if (!ok) return NextResponse.json({ error: 'No se pudo eliminar' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
