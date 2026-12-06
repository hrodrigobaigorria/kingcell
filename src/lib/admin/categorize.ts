import type { Category } from '@/lib/types';
import { aiEnabled, aiJSON } from '@/lib/ai/openai';

// Heuristica por palabras clave (siempre disponible, sin IA).
// ORDEN = prioridad: el TIPO de producto manda sobre la marca. Primero audio/parlantes/etc.,
// después cargadores y accesorios, y "celulares" queda AL FINAL (solo si el producto ES el teléfono,
// no un accesorio que menciona una marca de celular, ej. "Cargador iPhone" = cargadores, no celulares).
const HEUR: { re: RegExp; cat: string }[] = [
  { re: /auricular|airpod|earbud|headphone|\bbuds\b|audifon|manos libres|\bin.?ear/i, cat: 'audio' },
  { re: /parlante|speaker|bocina|soundbar|barra de sonido/i, cat: 'parlantes' },
  { re: /smartwatch|\bwatch\b|reloj intel|smart ?band|pulsera intel/i, cat: 'smartwatch' },
  { re: /tablet|\bipad\b/i, cat: 'tablets' },
  { re: /notebook|laptop|monitor|\bpc\b|teclado|\bmouse\b|placa de|disco|\bssd\b|memoria ram|camara web|joystick|joistick|gamepad|\bcontrol\b|\bmando\b|consola|playstation|\bps[2345]\b|\bxbox\b|nintendo|\bwii\b|\bgamer?\b/i, cat: 'electronica' },
  { re: /cargador|power ?bank|bateria|fuente|\bpila\b/i, cat: 'cargadores' },
  { re: /funda|vidrio|templad|protector|soporte|cable|adaptador|carcas|\bcase\b|mica|\busb\b/i, cat: 'accesorios' },
  { re: /iphone|galaxy|redmi|moto\b|celular|smartphone|xiaomi|motorola|telefono|\btelefon/i, cat: 'celulares' },
];

export function heuristicCategory(name: string, valid: Set<string>, fallback: string): string {
  for (const h of HEUR) if (h.re.test(name) && valid.has(h.cat)) return h.cat;
  return fallback;
}

// Resuelve una categoria del Excel (texto libre) a un id valido, o null si no matchea.
export function resolveCategory(raw: string, categories: Category[]): string | null {
  const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
  const n = norm(raw);
  if (!n) return null;
  return categories.find((c) => c.id === n || norm(c.name) === n)?.id || null;
}

// Categoriza una lista de nombres a ids validos. Usa IA si hay OPENAI_API_KEY; si no, heuristica.
export async function categorizeNames(
  names: string[],
  categories: Category[],
  fallback: string,
): Promise<string[]> {
  const valid = new Set(categories.map((c) => c.id));
  const fb = valid.has(fallback) ? fallback : categories[0]?.id || 'accesorios';
  const base = names.map((n) => heuristicCategory(n, valid, fb));
  if (!aiEnabled() || names.length === 0) return base;

  const list = categories.map((c) => `${c.id} = ${c.name}`).join('; ');
  const out = [...base];
  const CHUNK = 120;
  for (let i = 0; i < names.length; i += CHUNK) {
    const chunk = names.slice(i, i + CHUNK);
    const sys = `Clasificas productos de una tienda de tecnologia. Asigna a cada producto UNA categoria de esta lista, usando el id exacto: ${list}. REGLA CLAVE: el TIPO de producto manda sobre la marca; que diga "iPhone", "Samsung" o "Motorola" NO lo hace un celular si es un accesorio. Ejemplos: "Cargador iPhone 20w" o "Cargador Motorola 33w" = cargadores (NO celulares); "Cable iPhone C a Lightning" = accesorios; "Auriculares Samsung" = audio; "Funda/Vidrio Samsung" = accesorios; "Parlante bluetooth" = parlantes; joysticks, controles, gamepads, consolas, teclados, mouse y gaming = electronica. Un producto va en "celulares" SOLO si ES el telefono en si (ej. "iPhone 15 Pro", "Samsung Galaxy A55 5G"). Elegi la categoria MAS ESPECIFICA. Responde SOLO JSON {"cats":["id","id",...]} con un id por producto, en el mismo orden que te los paso.`;
    const usr = chunk.map((n, k) => `${k + 1}. ${n}`).join('\n');
    const res = await aiJSON<{ cats: string[] }>(sys, usr, { maxTokens: 1600 });
    if (res?.cats && Array.isArray(res.cats)) {
      res.cats.forEach((c, k) => {
        if (valid.has(c)) out[i + k] = c;
      });
    }
  }
  return out;
}
