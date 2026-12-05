import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { searchImages } from '@/lib/images/search';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const q = new URL(req.url).searchParams.get('q') || '';
  const results = await searchImages(q);
  return NextResponse.json({ results });
}
