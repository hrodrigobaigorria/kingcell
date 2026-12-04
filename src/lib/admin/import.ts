import readXlsxFile from 'read-excel-file/node';
import { Readable } from 'node:stream';

// Parseo de planillas (xlsx) para la importacion de productos. Server-only.

export type ParsedSheet = { headers: string[]; rows: Record<string, string>[] };

export async function parseSpreadsheet(buffer: Buffer): Promise<ParsedSheet> {
  // Readable.from([buffer]) -> un solo chunk con todo el buffer (Readable.from(buffer) lo itera byte a byte).
  const stream = Readable.from([buffer]);
  const res = (await readXlsxFile(stream)) as unknown;
  // read-excel-file devuelve [{ sheet, data: [[...]] }] (una entrada por hoja) o, en otras versiones, un 2D directo.
  let raw: (string | number | Date | null)[][] = [];
  if (Array.isArray(res)) {
    const first = res[0] as unknown;
    if (first && typeof first === 'object' && !Array.isArray(first) && 'data' in (first as object)) {
      raw = ((first as { data?: (string | number | Date | null)[][] }).data as (string | number | Date | null)[][]) || [];
    } else {
      raw = res as (string | number | Date | null)[][];
    }
  }
  if (!raw || raw.length === 0) return { headers: [], rows: [] };

  const rawHeaders = raw[0].map((h, i) => {
    const s = h == null ? '' : String(h).trim();
    return s || `Columna ${i + 1}`;
  });
  // headers unicos
  const seen = new Map<string, number>();
  const headers = rawHeaders.map((h) => {
    const n = (seen.get(h) || 0) + 1;
    seen.set(h, n);
    return n > 1 ? `${h} (${n})` : h;
  });

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < raw.length; r++) {
    const arr = raw[r];
    if (!arr) continue;
    const obj: Record<string, string> = {};
    let any = false;
    headers.forEach((h, i) => {
      const v = arr[i];
      const s = v == null ? '' : String(v).trim();
      obj[h] = s;
      if (s) any = true;
    });
    if (any) rows.push(obj);
  }
  return { headers, rows };
}

export type ColMap = {
  name: string | null;
  cost: string | null;
  brand: string | null;
  category: string | null;
  stock: string | null;
  sku: string | null;
  image: string | null;
};

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

export function detectMapping(headers: string[]): ColMap {
  const find = (res: RegExp[]) => headers.find((h) => res.some((re) => re.test(norm(h)))) || null;
  const cost = find([/costo/, /\bcost\b/, /compra/, /p\.?\s*cost/]) || find([/precio/, /unitario/, /valor/]);
  return {
    name: find([/nombre/, /producto/, /descrip/, /articulo/, /detalle/, /modelo/, /\bitem\b/]),
    cost,
    brand: find([/marca/, /brand/, /fabricante/]),
    category: find([/categor/, /rubro/, /familia/, /\btipo\b/]),
    stock: find([/stock/, /cantidad/, /existencia/, /\bqty\b/, /unidades/, /disponible/]),
    sku: find([/\bsku\b/, /codigo/, /\bcod\b/, /\bean\b/, /barcode/, /\bupc\b/]),
    image: find([/imagen/, /image/, /foto/, /\bimg\b/, /\burl\b/]),
  };
}

// Numero desde texto, tolerante a formatos ($, miles, decimales AR/US).
export function toNumber(s: string | number): number {
  if (typeof s === 'number') return isNaN(s) ? 0 : s;
  if (!s) return 0;
  let t = String(s).trim().replace(/[^\d.,-]/g, '');
  const hasDot = t.includes('.');
  const hasComma = t.includes(',');
  if (hasDot && hasComma) {
    // el ULTIMO separador es el decimal (AR: . miles , decimal · US: , miles . decimal)
    if (t.lastIndexOf(',') > t.lastIndexOf('.')) t = t.replace(/\./g, '').replace(',', '.');
    else t = t.replace(/,/g, '');
  } else if (hasComma) {
    t = t.replace(/\./g, '').replace(',', '.'); // coma = decimal (AR)
  } else if (hasDot) {
    // solo puntos: miles AR si cada grupo post-punto tiene 3 digitos (ej. 3.500, 1.500.000); si no, decimal
    const parts = t.split('.');
    if (parts.length >= 2 && parts.slice(1).every((p) => p.length === 3)) t = parts.join('');
  }
  const n = parseFloat(t);
  return isNaN(n) ? 0 : n;
}

export type BuiltRow = {
  name: string;
  cost: number;
  brand: string;
  category: string; // texto crudo del Excel (puede estar vacio)
  stock: number;
  sku: string;
  image: string;
};

export function buildRows(rows: Record<string, string>[], map: ColMap): BuiltRow[] {
  return rows
    .map((r) => ({
      name: map.name ? (r[map.name] || '').slice(0, 200).trim() : '',
      cost: map.cost ? toNumber(r[map.cost]) : 0,
      brand: map.brand ? (r[map.brand] || '').slice(0, 80).trim() : '',
      category: map.category ? (r[map.category] || '').trim() : '',
      stock: map.stock ? Math.max(0, Math.round(toNumber(r[map.stock]))) : 0,
      sku: map.sku ? (r[map.sku] || '').slice(0, 60).trim() : '',
      image: map.image ? (r[map.image] || '').slice(0, 1000).trim() : '',
    }))
    .filter((x) => x.name);
}
