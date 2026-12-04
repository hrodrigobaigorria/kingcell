// Markup por regla: se define "estos productos llevan X por ciento" y el precio de venta
// se calcula sobre el costo. Puro (sin deps), se usa en el cliente (preview) y el server (commit).

export type MarkupRule = {
  type: 'category' | 'brand' | 'keyword';
  value: string;
  percent: number;
};

export type Rounding = 'none' | '10' | '100' | '990';

export type MarkupConfig = {
  defaultPercent: number;
  rules: MarkupRule[];
  round?: Rounding;
};

type P = { name: string; brand: string; category: string };

// Porcentaje que aplica a un producto: la PRIMERA regla que matchea (en orden), o el default.
export function percentFor(p: P, cfg: MarkupConfig): number {
  for (const r of cfg.rules) {
    const v = (r.value || '').toLowerCase().trim();
    if (!v) continue;
    const hit =
      r.type === 'category'
        ? (p.category || '').toLowerCase().trim() === v
        : r.type === 'brand'
          ? (p.brand || '').toLowerCase().trim() === v
          : (p.name || '').toLowerCase().includes(v);
    if (hit) return r.percent;
  }
  return cfg.defaultPercent;
}

export function roundPrice(n: number, round: Rounding = 'none'): number {
  if (n <= 0) return 0;
  if (round === '10') return Math.round(n / 10) * 10;
  if (round === '100') return Math.round(n / 100) * 100;
  if (round === '990') return Math.max(990, Math.round((n - 990) / 1000) * 1000 + 990);
  return Math.round(n);
}

export function salePrice(cost: number, p: P, cfg: MarkupConfig): number {
  const pct = percentFor(p, cfg);
  return Math.max(0, roundPrice(cost * (1 + pct / 100), cfg.round || 'none'));
}
