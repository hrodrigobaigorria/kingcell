import type { Product, ProductInput } from '@/lib/types';
import { supabaseAdmin } from '@/lib/supabase/server';
import { mapRow } from '@/lib/products';
import { slugify } from '@/lib/format';

// CRUD de productos para el panel admin. Usa service-role (bypassea RLS: ve/edita todo,
// incluso productos inactivos). Nunca se importa desde el cliente.

// Coacciona el body (no confiable) de la API a un ProductInput saneado.
export function parseProductInput(b: Record<string, unknown>): ProductInput {
  const tag = b?.tag === 'top' || b?.tag === 'deal' ? (b.tag as 'top' | 'deal') : null;
  const price = Number(b?.price) || 0;
  return {
    name: String(b?.name ?? '').slice(0, 200),
    brand: String(b?.brand ?? '').slice(0, 80),
    category: String(b?.category ?? 'celulares').slice(0, 40),
    price,
    oldPrice: Number(b?.oldPrice) || price,
    image: String(b?.image ?? '').slice(0, 1000),
    tag,
    freeShipping: b?.freeShipping === undefined ? true : !!b.freeShipping,
    cuotas: Number(b?.cuotas) || 12,
    stock: Number(b?.stock) || 0,
    active: b?.active === undefined ? true : !!b.active,
  };
}

function toRow(input: ProductInput) {
  return {
    name: input.name.trim(),
    brand: input.brand.trim(),
    category: input.category,
    price: Math.max(0, Math.round(input.price || 0)),
    old_price: Math.max(0, Math.round(input.oldPrice || input.price || 0)),
    image: input.image.trim(),
    tag: input.tag || null,
    free_shipping: !!input.freeShipping,
    cuotas: Math.max(1, Math.round(input.cuotas || 1)),
    stock: Math.max(0, Math.round(input.stock || 0)),
    active: !!input.active,
    rating: input.rating ?? 4.5,
    reviews: input.reviews ?? 0,
  };
}

// Todos los productos (incl. inactivos), mas nuevos primero.
export async function getAllProducts(): Promise<Product[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data, error } = await sb.from('products').select('*').order('id', { ascending: false });
  if (error || !data) return [];
  return data.map(mapRow);
}

export async function createProduct(input: ProductInput): Promise<Product | null> {
  const sb = supabaseAdmin();
  if (!sb) return null;
  const base = toRow(input);
  const slug = slugify(input.name) || 'producto';
  let row = { ...base, slug };
  let res = await sb.from('products').insert(row).select().single();
  if (res.error && /duplicate|unique/i.test(res.error.message)) {
    row = { ...base, slug: `${slug}-${Math.random().toString(36).slice(2, 6)}` };
    res = await sb.from('products').insert(row).select().single();
  }
  if (res.error || !res.data) return null;
  return mapRow(res.data);
}

export async function updateProduct(id: number, input: ProductInput): Promise<Product | null> {
  const sb = supabaseAdmin();
  if (!sb) return null;
  const patch = { ...toRow(input), slug: slugify(input.name) || `producto-${id}` };
  let res = await sb.from('products').update(patch).eq('id', id).select().single();
  if (res.error && /duplicate|unique/i.test(res.error.message)) {
    res = await sb
      .from('products')
      .update({ ...patch, slug: `${patch.slug}-${Math.random().toString(36).slice(2, 6)}` })
      .eq('id', id)
      .select()
      .single();
  }
  if (res.error || !res.data) return null;
  return mapRow(res.data);
}

// Inserción masiva (importación). Genera slugs únicos precargando los existentes.
export async function bulkCreateProducts(
  inputs: ProductInput[],
): Promise<{ imported: number; errors: number }> {
  const sb = supabaseAdmin();
  if (!sb || inputs.length === 0) return { imported: 0, errors: inputs.length };
  const { data: existing } = await sb.from('products').select('slug');
  const used = new Set<string>((existing || []).map((e: { slug: string }) => e.slug));
  const uniqueSlug = (name: string) => {
    const base = slugify(name) || 'producto';
    let slug = base;
    let n = 2;
    while (used.has(slug)) slug = `${base}-${n++}`;
    used.add(slug);
    return slug;
  };
  const rows = inputs.map((input) => ({ ...toRow(input), slug: uniqueSlug(input.name) }));
  let imported = 0;
  let errors = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200);
    const { data, error } = await sb.from('products').insert(batch).select('id');
    if (error || !data) errors += batch.length;
    else imported += data.length;
  }
  return { imported, errors };
}

export async function deleteProduct(id: number): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const { error } = await sb.from('products').delete().eq('id', id);
  return !error;
}

// Sube una imagen al bucket publico 'product-images' y devuelve la URL publica.
export async function uploadProductImage(
  bytes: ArrayBuffer,
  ext: string,
  contentType: string,
): Promise<string | null> {
  const sb = supabaseAdmin();
  if (!sb) return null;
  const safeExt = (ext || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'jpg';
  const path = `p/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const { error } = await sb.storage
    .from('product-images')
    .upload(path, bytes, { contentType: contentType || 'image/jpeg', upsert: false });
  if (error) return null;
  const { data } = sb.storage.from('product-images').getPublicUrl(path);
  return data.publicUrl || null;
}
