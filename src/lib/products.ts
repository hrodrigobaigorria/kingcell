import type { Product, Category } from '@/lib/types';
import { CATEGORIES, SEED_PRODUCTS } from '@/lib/data/catalog';
import { supabaseServer } from '@/lib/supabase/server';

// Mapea una fila de Supabase (snake_case) al tipo Product (camelCase).
export function mapRow(r: Record<string, unknown>): Product {
  return {
    id: Number(r.id),
    slug: String(r.slug ?? ''),
    name: String(r.name ?? ''),
    brand: String(r.brand ?? ''),
    category: String(r.category ?? ''),
    price: Number(r.price ?? 0),
    oldPrice: Number(r.old_price ?? r.price ?? 0),
    image: String(r.image ?? ''),
    images: Array.isArray(r.images) ? (r.images as unknown[]).map(String).filter(Boolean) : [],
    tag: (r.tag as Product['tag']) ?? null,
    freeShipping: Boolean(r.free_shipping ?? true),
    cuotas: Number(r.cuotas ?? 12),
    rating: Number(r.rating ?? 4.5),
    reviews: Number(r.reviews ?? 0),
    stock: Number(r.stock ?? 0),
    active: Boolean(r.active ?? true),
    sku: String(r.sku ?? ''),
  };
}

// Productos activos. Si no hay Supabase configurado (o la tabla esta vacia / falla),
// cae al catalogo seed -> la tienda siempre renderiza.
export async function getProducts(): Promise<Product[]> {
  const sb = supabaseServer();
  if (!sb) return SEED_PRODUCTS;
  try {
    const { data, error } = await sb.from('products').select('*').eq('active', true).order('id');
    if (error || !data || data.length === 0) return SEED_PRODUCTS;
    return data.map(mapRow);
  } catch {
    return SEED_PRODUCTS;
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const all = await getProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

// Productos relacionados para cross-sell: misma categoria, mejor calificados; completa con otros si faltan.
export async function getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
  const all = await getProducts();
  const others = all.filter((p) => p.id !== product.id);
  const score = (p: Product) => (p.category === product.category ? 1000 : 0) + p.rating * 10 + Math.min(p.reviews, 500) / 100;
  return others.sort((a, b) => score(b) - score(a)).slice(0, limit);
}

export async function getCategories(): Promise<Category[]> {
  return CATEGORIES;
}
