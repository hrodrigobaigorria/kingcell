// Infra de IA con OpenAI. Server-only. Gateada por OPENAI_API_KEY: si no está, degrada (null).
// Modelo por defecto: gpt-4o-mini (barato y de sobra para clasificar / mapear / describir).
// Configurable por env OPENAI_MODEL.

const KEY = process.env.OPENAI_API_KEY || '';
const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export function aiEnabled(): boolean {
  return !!KEY;
}

// Chat con respuesta JSON forzada. Devuelve el objeto parseado, o null si no hay key / falla.
export async function aiJSON<T = unknown>(
  system: string,
  user: string,
  opts: { maxTokens?: number; model?: string } = {},
): Promise<T | null> {
  if (!KEY) return null;
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: opts.model || MODEL,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        response_format: { type: 'json_object' },
        temperature: 0,
        max_tokens: opts.maxTokens ?? 2000,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const txt = j.choices?.[0]?.message?.content;
    if (!txt) return null;
    return JSON.parse(txt) as T;
  } catch {
    return null;
  }
}

// Texto libre (descripciones, copy). Devuelve string o null.
export async function aiText(
  system: string,
  user: string,
  opts: { maxTokens?: number; model?: string } = {},
): Promise<string | null> {
  if (!KEY) return null;
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: opts.model || MODEL,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
        temperature: 0.4,
        max_tokens: opts.maxTokens ?? 500,
      }),
      signal: AbortSignal.timeout(45000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    return j.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
