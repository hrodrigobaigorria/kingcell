import { aiEnabled } from '@/lib/ai/openai';

// OCR de listas de precios de proveedor (foto). El cliente manda la imagen partida en BANDAS
// ampliadas (más preciso); acá se OCR-ea cada una con IA de visión y se mergean los productos.

export type OcrRow = { name: string; cost: number; stock: number };

const KEY = process.env.OPENAI_API_KEY || '';
const VISION_MODEL = process.env.OPENAI_VISION_MODEL || 'gpt-4o';

const SYSTEM =
  'Extraés una lista de precios de proveedor (Argentina) desde una FOTO ampliada (una parte de una lista más grande). ' +
  'Las columnas son: nombre, cantidad, COSTO UNITARIO (primer símbolo $), COSTO TOTAL (segundo $), venta sugerida (última, en rojo). ' +
  'Los números usan punto como separador de miles: "8.500"=8500, "170.000"=170000. ' +
  'Leé los dígitos con MUCHO cuidado. Extraé cada fila con: nombre, cantidad, y costo_unitario (el UNITARIO, NO el total ni la venta). ' +
  'Ignorá encabezados, totales generales y los nombres de caja ("Caja Nro 1/2/3"). ' +
  'Respondé SOLO JSON: {"productos":[{"nombre":string,"cantidad":number,"costo_unitario":number}]}';

async function ocrBand(dataUrl: string): Promise<OcrRow[]> {
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: VISION_MODEL,
        messages: [
          { role: 'system', content: SYSTEM },
          {
            role: 'user',
            content: [
              { type: 'text', text: 'Extraé los productos de esta parte de la lista.' },
              { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
            ],
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        max_tokens: 3000,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) return [];
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const prods = (JSON.parse(j.choices?.[0]?.message?.content || '{}').productos || []) as Record<string, unknown>[];
    return prods
      .map((p) => ({
        name: String(p.nombre || '').trim().slice(0, 160),
        cost: Math.max(0, Math.round(Number(p.costo_unitario) || 0)),
        stock: Math.max(0, Math.round(Number(p.cantidad) || 0)),
      }))
      .filter((x) => x.name);
  } catch {
    return [];
  }
}

// bands: data URLs (data:image/jpeg;base64,...) de las bandas recortadas en el cliente.
export async function ocrPriceList(bands: string[]): Promise<OcrRow[]> {
  if (!aiEnabled() || !bands.length) return [];
  const results = await Promise.all(bands.slice(0, 8).map(ocrBand));
  const seen = new Set<string>();
  const out: OcrRow[] = [];
  for (const row of results.flat()) {
    const k = row.name.toLowerCase().replace(/\s+/g, ' ').trim();
    if (!k || seen.has(k)) continue; // dedup del solape entre bandas
    seen.add(k);
    out.push(row);
  }
  return out;
}
