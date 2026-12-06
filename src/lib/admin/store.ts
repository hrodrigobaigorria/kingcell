import type { Product, ProductInput } from '@/lib/types';
import { supabaseAdmin } from '@/lib/supabase/server';
import { mapRow } from '@/lib/products';
import { slugify } from '@/lib/format';

// CRUD de productos para el panel admin. Usa service-role (bypassea RLS: ve/edita todo,
// incluso productos inactivos). Nunca se importa desde el cliente.

// ¿La tabla tiene la columna `images` (galería)? Se prueba una vez por proceso.
// Degrada elegante si la migración de supabase.sql todavía no corrió (mismo criterio que `sku`).
let _hasImages: boolean | null = null;
async function imagesSupported(sb: NonNullable<ReturnType<typeof supabaseAdmin>>): Promise<boolean> {
  if (_hasImages !== null) return _hasImages;
  const r = await sb.from('products').select('images').limit(1);
  _hasImages = !r.error;
  return _hasImages;
}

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
    images: Array.isArray(b?.images)
      ? (b.images as unknown[]).map((x) => String(x).slice(0, 1000)).filter(Boolean).slice(0, 8)
      : [],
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
  const base: Record<string, unknown> = toRow(input);
  if (await imagesSupported(sb)) base.images = input.images ?? [];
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
  const patch: Record<string, unknown> = { ...toRow(input), slug: slugify(input.name) || `producto-${id}` };
  if (await imagesSupported(sb)) patch.images = input.images ?? [];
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

// Upsert para re-importar una lista: si el producto ya existe (match por SKU o, si no, por nombre)
// ACTUALIZA SOLO EL PRECIO (preserva imagen, categoría, stock, etc.); si no existe, lo crea.
// Devuelve cuántos se crearon y cuántos se actualizaron.
export async function bulkUpsertProducts(
  inputs: ProductInput[],
): Promise<{ created: number; updated: number; errors: number }> {
  const sb = supabaseAdmin();
  if (!sb || inputs.length === 0) return { created: 0, updated: 0, errors: inputs.length };

  // Detecta si existe la columna sku. Si no se corrió la migración, matchea solo por nombre (degrada).
  let hasSku = true;
  let sel = await sb.from('products').select('id,slug,name,sku');
  if (sel.error) {
    hasSku = false;
    sel = await sb.from('products').select('id,slug,name');
  }
  const existing = (sel.data || []) as { id: number; slug: string; name: string; sku?: string }[];

  const used = new Set<string>();
  const byName = new Map<string, number>();
  const bySku = new Map<string, number>();
  for (const e of existing) {
    used.add(e.slug);
    const nk = slugify(e.name || '');
    if (nk && !byName.has(nk)) byName.set(nk, e.id);
    if (hasSku) {
      const sk = String(e.sku || '').trim().toLowerCase();
      if (sk && !bySku.has(sk)) bySku.set(sk, e.id);
    }
  }

  const uniqueSlug = (name: string) => {
    const base = slugify(name) || 'producto';
    let slug = base;
    let n = 2;
    while (used.has(slug)) slug = `${base}-${n++}`;
    used.add(slug);
    return slug;
  };

  const toInsert: Record<string, unknown>[] = [];
  const toUpdate: { id: number; price: number; sku: string }[] = [];
  const matched = new Set<number>();
  for (const inp of inputs) {
    const sk = String(inp.sku || '').trim().toLowerCase();
    const nk = slugify(inp.name);
    const id = (hasSku && sk && bySku.get(sk)) || byName.get(nk);
    if (id && !matched.has(id)) {
      matched.add(id);
      toUpdate.push({ id, price: Math.max(0, Math.round(inp.price || 0)), sku: (inp.sku || '').trim() });
    } else {
      const row: Record<string, unknown> = { ...toRow(inp), slug: uniqueSlug(inp.name) };
      if (hasSku) row.sku = (inp.sku || '').trim();
      toInsert.push(row);
    }
  }

  let created = 0;
  let updated = 0;
  let errors = 0;
  for (let i = 0; i < toInsert.length; i += 200) {
    const batch = toInsert.slice(i, i + 200);
    const { data, error } = await sb.from('products').insert(batch).select('id');
    if (error || !data) errors += batch.length;
    else created += data.length;
  }
  for (const u of toUpdate) {
    // Solo el precio (y old_price para no dejar una oferta falsa). Si hay columna sku y trae uno, se guarda.
    const patch: Record<string, unknown> = { price: u.price, old_price: u.price };
    if (hasSku && u.sku) patch.sku = u.sku;
    const { error } = await sb.from('products').update(patch).eq('id', u.id);
    if (error) errors++;
    else updated++;
  }
  return { created, updated, errors };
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
