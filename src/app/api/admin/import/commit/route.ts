import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin/session';
import { bulkUpsertProducts } from '@/lib/admin/store';
import { salePrice, type MarkupConfig, type MarkupRule, type Rounding } from '@/lib/admin/markup';
import { categorizeNames, resolveCategory } from '@/lib/admin/categorize';
import { CATEGORIES } from '@/lib/data/catalog';
import type { ProductInput } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

type BuiltRow = { name: string; cost: number; brand: string; category: string; stock: number; sku: string; image: string };

function parseMarkup(m: unknown): MarkupConfig {
  const o = (m || {}) as Record<string, unknown>;
  const rawRules = Array.isArray(o.rules) ? (o.rules as Record<string, unknown>[]) : [];
  const rules: MarkupRule[] = rawRules
    .filter((r) => r && r.value && Number.isFinite(Number(r.percent)))
    .map((r) => ({
      type: (['category', 'brand', 'keyword'].includes(String(r.type)) ? r.type : 'keyword') as MarkupRule['type'],
      value: String(r.value),
      percent: Number(r.percent),
    }));
  const round = (['none', '10', '100', '990'].includes(String(o.round)) ? o.round : 'none') as Rounding;
  return { defaultPercent: Number(o.defaultPercent) || 0, rules, round };
}

export async function POST(req: Request) {
  if (!isAdmin()) return NextResponse.json({ error: 'no autorizado' }, { status: 401 });
  const body = (await req.json().catch(() => null)) as
    | { rows?: BuiltRow[]; markup?: unknown; defaultCategory?: string; autoCategorize?: boolean }
    | null;
  if (!body?.rows?.length) return NextResponse.json({ error: 'no hay productos para importar' }, { status: 400 });

  const rows = body.rows.filter((r) => r && typeof r.name === 'string' && r.name.trim()).slice(0, 5000);
  if (rows.length === 0) return NextResponse.json({ error: 'ningún producto válido (falta el nombre)' }, { status: 400 });

  const markup = parseMarkup(body.markup);
  const defCat = CATEGORIES.some((c) => c.id === body.defaultCategory)
    ? body.defaultCategory!
    : CATEGORIES.find((c) => c.id === 'accesorios')?.id || CATEGORIES[0].id;

  // Categorías: la mapeada del Excel si resuelve, o auto (IA/heurística).
  const resolved: (string | null)[] = rows.map((r) => resolveCategory(r.category, CATEGORIES));
  const autoIdx = resolved.map((c, i) => (c ? -1 : i)).filter((i) => i >= 0);
  if (autoIdx.length) {
    const cats =
      body.autoCategorize === false
        ? autoIdx.map(() => defCat)
        : await categorizeNames(autoIdx.map((i) => rows[i].name), CATEGORIES, defCat);
    autoIdx.forEach((idx, k) => {
      resolved[idx] = cats[k] || defCat;
    });
  }

  const inputs: ProductInput[] = rows.map((r, i) => {
    const category = resolved[i] || defCat;
    const cost = Math.max(0, Number(r.cost) || 0);
    const price = salePrice(cost, { name: r.name, brand: r.brand || '', category }, markup);
    return {
      name: r.name.trim(),
      brand: (r.brand || '').trim(),
      category,
      price,
      oldPrice: price, // sin oferta por defecto
      image: (r.image || '').trim(),
      tag: null,
      freeShipping: true,
      cuotas: 12,
      stock: Math.max(0, Math.round(Number(r.stock) || 0)),
      active: price > 0, // si no hay costo/precio, queda oculto para que el dueño lo revise
      sku: (r.sku || '').trim(),
    };
  });

  // Upsert: existentes (por SKU o nombre) solo actualizan precio; los nuevos se crean.
  const { created, updated, errors } = await bulkUpsertProducts(inputs);
  const hidden = inputs.filter((p) => !p.active).length;
  return NextResponse.json({ created, updated, errors, total: inputs.length, hidden });
}
