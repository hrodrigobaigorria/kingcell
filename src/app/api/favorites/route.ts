import { NextResponse } from 'next/server';
import { getServerUser } from '@/lib/supabase/auth';
import { toggleFavorite } from '@/lib/store/account';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: 'Iniciá sesión para guardar favoritos' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const pid = Number(b?.productId);
  if (!pid) return NextResponse.json({ error: 'Falta el producto' }, { status: 400 });
  const favorite = await toggleFavorite(user.id, pid);
  return NextResponse.json({ favorite });
}
