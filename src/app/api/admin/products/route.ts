import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { getAllProducts, createProduct, parseProductInput } from '@/lib/admin/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  return NextResponse.json({ products: await getAllProducts() });
}

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'body invalido' }, { status: 400 });
  const input = parseProductInput(body);
  if (!input.name) return NextResponse.json({ error: 'Falta el nombre' }, { status: 400 });
  const product = await createProduct(input);
  if (!product) return NextResponse.json({ error: 'No se pudo crear (revisa la conexion a Supabase)' }, { status: 500 });
  return NextResponse.json({ product });
}
