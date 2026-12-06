import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { ocrPriceList } from '@/lib/admin/import-image';
import { aiEnabled } from '@/lib/ai/openai';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  if (!aiEnabled()) return NextResponse.json({ error: 'La lectura de fotos necesita OPENAI_API_KEY.' }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  const bands = Array.isArray(b?.bands)
    ? b.bands.filter((x: unknown) => typeof x === 'string' && (x as string).startsWith('data:image')).slice(0, 8)
    : [];
  if (!bands.length) return NextResponse.json({ error: 'No se recibió la imagen.' }, { status: 400 });
  const rows = await ocrPriceList(bands);
  if (!rows.length) return NextResponse.json({ error: 'No se pudieron leer productos de la foto. Probá con una más nítida.' }, { status: 400 });
  return NextResponse.json({ rows });
}
