import { NextResponse } from 'next/server';
import { getServerUser } from '@/lib/supabase/auth';
import { supabaseAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const user = await getServerUser();
  if (!user) return NextResponse.json({ error: 'Iniciá sesión para dejar tu opinión' }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const productId = Number(b?.productId);
  if (!productId) return NextResponse.json({ error: 'Falta el producto' }, { status: 400 });

  const rating = Math.min(5, Math.max(1, Math.floor(Number(b?.rating) || 5)));
  const comment = String(b?.comment || '').slice(0, 1000).trim();
  const author = (String(b?.author || '').slice(0, 80).trim() || user.email.split('@')[0]) || 'Cliente';

  const sb = supabaseAdmin();
  if (!sb) return NextResponse.json({ error: 'No disponible' }, { status: 500 });

  // Una reseña por usuario+producto (editable): reemplaza la anterior.
  await sb.from('product_reviews').delete().eq('product_id', productId).eq('user_id', user.id);
  const { error } = await sb.from('product_reviews').insert({
    product_id: productId,
    user_id: user.id,
    author,
    rating,
    comment,
    approved: true,
  });
  if (error) return NextResponse.json({ error: 'No se pudo guardar tu opinión' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
