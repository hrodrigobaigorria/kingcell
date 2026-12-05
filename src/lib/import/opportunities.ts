import { supabaseAdmin } from '@/lib/supabase/server';
import { aiJSON, aiEnabled } from '@/lib/ai/openai';

export type Opportunity = {
  id: number;
  title: string;
  category: string;
  ml_demand: string; // alta | media | baja
  ml_price: number; // precio de venta estimado en AR (ARS)
  supplier_price: number; // costo puesto estimado en AR (ARS)
  margin_pct: number;
  source_url: string; // link de búsqueda en Alibaba
  note: string;
  created_at: string;
};

function alibabaSearch(q: string): string {
  return `https://www.alibaba.com/trade/search?SearchText=${encodeURIComponent(q.slice(0, 80))}`;
}

type AiOut = {
  dolar_referencia?: number;
  oportunidades?: Array<{
    producto?: string;
    mayorista_usd?: number;
    venta_usd?: number;
    demanda?: string;
    razon?: string;
    busqueda_alibaba?: string;
  }>;
};

const SYSTEM = `Sos un analista de comercio e importación para una tienda en ARGENTINA que importa productos (típicamente de China/Alibaba) y los revende.
Dado un rubro, proponé entre 8 y 12 productos CONCRETOS y específicos (modelos o tipos puntuales, no categorías genéricas) que convenga importar y revender en Argentina HOY, priorizando buena demanda y buen margen.
Para cada producto estimá, con tu conocimiento de mercado (son ESTIMACIONES para investigar, NO datos exactos):
- mayorista_usd: costo unitario mayorista aproximado en USD comprando en Alibaba (volumen chico/medio).
- venta_usd: precio de venta al público en Argentina expresado en USD (los importados suelen estar dolarizados).
- demanda: "alta", "media" o "baja".
- razon: 1 o 2 frases de por qué es oportunidad (demanda, margen, tendencia) y supuestos.
- busqueda_alibaba: 2 a 5 palabras en INGLÉS para buscar ese producto en Alibaba.
Devolvé también dolar_referencia: el dólar (ARS por USD) que asumís para mostrar precios en pesos (usá un paralelo/MEP realista).
Sé conservador y realista; no inventes precios absurdos. venta_usd debe ser mayor que mayorista_usd.
Respondé SOLO JSON con esta forma exacta:
{"dolar_referencia": number, "oportunidades": [{"producto": string, "mayorista_usd": number, "venta_usd": number, "demanda": string, "razon": string, "busqueda_alibaba": string}]}`;

export async function generateOpportunities(
  niche: string,
  dolarInput?: number,
): Promise<{ ok: boolean; opportunities?: Opportunity[]; error?: string }> {
  if (!aiEnabled()) return { ok: false, error: 'La IA no está configurada (falta OPENAI_API_KEY).' };
  const rubro = String(niche || '').trim().slice(0, 120);
  if (!rubro) return { ok: false, error: 'Escribí un rubro o tipo de producto.' };

  const user = `Rubro: ${rubro}${dolarInput && dolarInput > 0 ? `\nUsá este dólar de referencia: ${dolarInput} ARS por USD.` : ''}`;
  const out = await aiJSON<AiOut>(SYSTEM, user, { maxTokens: 2800 });
  if (!out || !Array.isArray(out.oportunidades) || !out.oportunidades.length)
    return { ok: false, error: 'No se pudo generar la lista. Probá de nuevo o con otro rubro.' };

  const dolar = dolarInput && dolarInput > 0 ? dolarInput : Number(out.dolar_referencia) > 0 ? Number(out.dolar_referencia) : 1000;

  const rows = out.oportunidades
    .slice(0, 15)
    .map((o) => {
      const title = String(o.producto || '').trim().slice(0, 160);
      const usdCost = Math.max(0, Number(o.mayorista_usd) || 0);
      const usdSell = Math.max(0, Number(o.venta_usd) || 0);
      const costo = Math.round(usdCost * dolar);
      const venta = Math.round(usdSell * dolar);
      const margin = usdSell > 0 && usdSell > usdCost ? Math.round(((usdSell - usdCost) / usdSell) * 100) : 0;
      const demanda = ['alta', 'media', 'baja'].includes(String(o.demanda)) ? String(o.demanda) : 'media';
      const note = `${String(o.razon || '').trim().slice(0, 380)} (mayorista ~US$${usdCost}, venta ~US$${usdSell}, dólar $${dolar})`;
      return {
        title,
        category: rubro,
        ml_demand: demanda,
        ml_price: venta,
        supplier_price: costo,
        margin_pct: margin,
        source_url: alibabaSearch(o.busqueda_alibaba || title),
        note,
      };
    })
    .filter((r) => r.title && r.margin_pct > 0);

  if (!rows.length) return { ok: false, error: 'La IA no devolvió productos válidos. Probá otro rubro.' };

  const sb = supabaseAdmin();
  let saved: Opportunity[] = [];
  if (sb) {
    const { data } = await sb.from('import_opportunities').insert(rows).select('*');
    if (data) saved = data as Opportunity[];
  }
  // Si no se pudo guardar (sin DB/tabla), devolvemos igual para mostrar (ids temporales).
  if (!saved.length) saved = rows.map((r, i) => ({ ...r, id: -(i + 1), created_at: new Date().toISOString() }));
  // Más margen primero.
  saved.sort((a, b) => b.margin_pct - a.margin_pct);
  return { ok: true, opportunities: saved };
}

export async function listOpportunities(): Promise<Opportunity[]> {
  const sb = supabaseAdmin();
  if (!sb) return [];
  const { data } = await sb.from('import_opportunities').select('*').order('margin_pct', { ascending: false }).limit(200);
  return (data || []) as Opportunity[];
}

export async function deleteOpportunity(id: number): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const { error } = await sb.from('import_opportunities').delete().eq('id', id);
  return !error;
}

export async function clearOpportunities(): Promise<boolean> {
  const sb = supabaseAdmin();
  if (!sb) return false;
  const { error } = await sb.from('import_opportunities').delete().gte('id', 0);
  return !error;
}
