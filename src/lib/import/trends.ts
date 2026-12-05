import { aiJSON, aiEnabled } from '@/lib/ai/openai';

// Tendencias reales de MercadoLibre Argentina, de la pagina publica (no la API).
// ponytail: parsea el JSON embebido de la pagina; si ML cambia el formato se rompe -> degrada a [].

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36';

// Ruido de navegacion a descartar (no son productos).
const NOISE = new Set([
  'ofertas', 'inicio', 'buscar', 'mercado libre', 'mercadolibre', 'ver mas', 'ver más', 'tiendas oficiales',
  'mas vendidos', 'más vendidos', 'historial', 'categorias', 'categorías', 'ayuda', 'mi cuenta', 'supermercado',
  'moda', 'vender', 'tendencias',
]);

export async function fetchTrends(): Promise<string[]> {
  try {
    const r = await fetch('https://tendencias.mercadolibre.com.ar/', {
      headers: { 'User-Agent': UA, 'Accept-Language': 'es-AR,es' },
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) return [];
    const html = await r.text();
    const seen = new Set<string>();
    const out: string[] = [];
    const re = /"keyword":"([^"]{2,60})"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html))) {
      const raw = m[1].trim();
      const k = raw.toLowerCase();
      if (!raw || seen.has(k) || NOISE.has(k)) continue;
      seen.add(k);
      out.push(raw);
    }
    return out.slice(0, 120);
  } catch {
    return [];
  }
}

// Filtro heurístico (fallback si no hay IA): productos de tecnología por palabra clave / marca.
const TECH_RE =
  /celular|smartphone|tel[ée]fono|iphone|ipad|tablet|notebook|laptop|computador|\bpc\b|monitor|teclado|mouse|auricular|parlante|bocina|smartwatch|smartband|reloj intelig|cargador|\busb\b|power ?bank|bater[ií]a|funda|templado|consola|playstation|\bps[45]\b|xbox|nintendo|\bswitch\b|joystick|\bcontrol\b|gamer|gaming|c[áa]mara|webcam|micr[óo]fono|pendrive|memoria|\bssd\b|\bhdd\b|disco|router|modem|smart ?tv|\btv\b|chromecast|proyector|drone|ring light|aro de luz|tr[íi]pode|impresora|placa de video|procesador|\bram\b|gabinete|cooler|airpods|earbuds|redmi|xiaomi|samsung|motorola|\bmoto\b|nokia|huawei|realme|\boppo\b|\bhonor\b|\blg\b|\bsony\b|lenovo|\bhp\b|dell|asus|acer|logitech|\bjbl\b|redragon|tp-?link|kingston|\bapple\b|pixel|nvidia|\bamd\b|intel|razer|corsair/i;

export async function techTrends(): Promise<{ trends: string[]; source: 'ia' | 'heuristica' | 'vacio' }> {
  const all = await fetchTrends();
  if (!all.length) return { trends: [], source: 'vacio' };

  if (aiEnabled()) {
    const out = await aiJSON<{ terminos?: string[] }>(
      'Te paso términos que están en tendencia en MercadoLibre Argentina. Devolvé SOLO los que son PRODUCTOS que una tienda de tecnología (celulares, computación, electrónica de consumo, audio, gaming, accesorios) podría vender e importar. Descartá servicios, navegación del sitio, alimentos/bebidas, ropa, deportes/clubes, electrodomésticos de línea blanca (heladera/lavarropas/cocina/aire acondicionado), autos, entradas, juguetes y todo lo que no sea tecnología. Respondé SOLO JSON: {"terminos": string[]} con los términos elegidos tal cual vinieron.',
      JSON.stringify(all),
      { maxTokens: 1500 },
    );
    const lower = new Map(all.map((t) => [t.toLowerCase(), t]));
    const picked = (out?.terminos || [])
      .map((x) => lower.get(String(x).toLowerCase().trim()))
      .filter((x): x is string => !!x);
    if (picked.length) return { trends: picked, source: 'ia' };
  }

  const h = all.filter((t) => TECH_RE.test(t));
  return { trends: h, source: 'heuristica' };
}
