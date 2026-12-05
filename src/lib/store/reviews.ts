import { supabaseServer } from '@/lib/supabase/server';

export type Review = { id: number; author: string; rating: number; comment: string; created_at: string };

// Reseñas aprobadas de un producto (lectura anon; RLS permite ver solo approved).
export async function getReviews(productId: number): Promise<Review[]> {
  const sb = supabaseServer();
  if (!sb) return [];
  const { data } = await sb
    .from('product_reviews')
    .select('id,author,rating,comment,created_at')
    .eq('product_id', productId)
    .eq('approved', true)
    .order('created_at', { ascending: false })
    .limit(30);
  return (data || []).map((r) => ({ ...r, rating: Number(r.rating) }));
}

export function reviewAverage(reviews: Review[]): number {
  if (!reviews.length) return 0;
  return reviews.reduce((a, r) => a + r.rating, 0) / reviews.length;
}
