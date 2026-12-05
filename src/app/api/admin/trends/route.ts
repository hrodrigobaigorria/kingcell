import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { techTrends } from '@/lib/import/trends';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET() {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const { trends, source } = await techTrends();
  return NextResponse.json({ trends, source });
}
