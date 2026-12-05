import { uploadProductImage } from '@/lib/admin/store';

// Búsqueda de imágenes para la carga de productos, vía DuckDuckGo (sin API key).
// Al elegir una, se re-hostea en el bucket de Supabase para que no dependa del sitio externo.

export type ImageResult = { url: string; thumb: string; source: string; title: string };

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36';

async function getVqd(query: string): Promise<string | null> {
  try {
    const r = await fetch(`https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(12000),
    });
    const html = await r.text();
    const m = html.match(/vqd=["']?([\d-]{8,})["']?/);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

function hostOf(u: string): string {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export async function searchImages(query: string): Promise<ImageResult[]> {
  const q = String(query || '').trim().slice(0, 100);
  if (!q) return [];
  const vqd = await getVqd(q);
  if (!vqd) return [];
  try {
    const url = `https://duckduckgo.com/i.js?l=ar-es&o=json&q=${encodeURIComponent(q)}&vqd=${vqd}&f=,,,&p=1`;
    const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://duckduckgo.com/' }, signal: AbortSignal.timeout(12000) });
    if (!r.ok) return [];
    const j = (await r.json()) as { results?: Array<Record<string, unknown>> };
    const results = Array.isArray(j.results) ? j.results : [];
    return results
      .slice(0, 24)
      .map((it) => ({
        url: String(it.image || ''),
        thumb: String(it.thumbnail || it.image || ''),
        source: String(it.source || '') || hostOf(String(it.url || '')),
        title: String(it.title || ''),
      }))
      .filter((x) => x.url.startsWith('http'));
  } catch {
    return [];
  }
}

// Guard SSRF básico (admin-only, pero no fetcheamos hosts internos).
// ponytail: chequeo por string, no resuelve DNS -> ceiling = DNS rebinding; suficiente para admin.
function isSafeHost(u: string): boolean {
  try {
    const h = new URL(u).hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h === '::1') return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.)/.test(h)) return false;
    if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return false;
    if (h.startsWith('fe80') || h.startsWith('fc') || h.startsWith('fd')) return false;
    return true;
  } catch {
    return false;
  }
}

// Descarga la imagen elegida y la sube al bucket propio. Devuelve la URL nuestra, o null.
export async function rehostImage(url: string): Promise<string | null> {
  if (!/^https?:\/\//i.test(url) || !isSafeHost(url)) return null;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://duckduckgo.com/' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    const ct = (r.headers.get('content-type') || '').split(';')[0].trim() || 'image/jpeg';
    if (!ct.startsWith('image/')) return null;
    const buf = await r.arrayBuffer();
    if (buf.byteLength < 500 || buf.byteLength > 8_000_000) return null;
    const ext = ct.split('/')[1] || 'jpg';
    return await uploadProductImage(buf, ext, ct);
  } catch {
    return null;
  }
}
