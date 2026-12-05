import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { rehostImage } from '@/lib/images/search';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const our = await rehostImage(String(b?.url || ''));
  if (!our) return NextResponse.json({ error: 'No se pudo guardar la imagen. Probá con otra.' }, { status: 400 });
  return NextResponse.json({ url: our });
}
