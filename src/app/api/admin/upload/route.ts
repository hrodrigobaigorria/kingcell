import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { uploadProductImage } from '@/lib/admin/store';

export const dynamic = 'force-dynamic';

const MAX = 6 * 1024 * 1024; // 6 MB

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'falta el archivo' }, { status: 400 });
  if (!file.type.startsWith('image/')) return NextResponse.json({ error: 'debe ser una imagen' }, { status: 400 });
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength > MAX) return NextResponse.json({ error: 'la imagen supera 6 MB' }, { status: 413 });
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
  const url = await uploadProductImage(bytes, ext, file.type);
  if (!url) return NextResponse.json({ error: 'no se pudo subir (revisa el bucket product-images)' }, { status: 500 });
  return NextResponse.json({ url });
}
