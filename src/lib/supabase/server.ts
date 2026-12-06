import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Next parchea fetch y CACHEA las respuestas en disco (Data Cache). El catalogo es data dinamica
// (cambia al importar/editar) -> forzamos no-store para que la tienda SIEMPRE refleje la DB.
// Sin esto, una lectura hecha con la tabla vacia quedaba cacheada y la tienda seguia mostrando
// el seed demo aunque ya hubiera productos reales.
const noStoreFetch = (input: RequestInfo | URL, init?: RequestInit) =>
  fetch(input, { ...init, cache: 'no-store' });

// Cliente de LECTURA (anon key) para server components. Null si no hay env configurada
// -> la app cae al catalogo seed (sirve para desarrollar sin la DB prendida).
let _read: SupabaseClient | null | undefined;
export function supabaseServer(): SupabaseClient | null {
  if (_read !== undefined) return _read;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  _read = url && key
    ? createClient(url, key, { auth: { persistSession: false }, global: { fetch: noStoreFetch } })
    : null;
  return _read;
}

// Cliente ADMIN (service role, SOLO server: panel admin, pedidos, webhooks). Nunca al cliente.
export function supabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key
    ? createClient(url, key, { auth: { persistSession: false }, global: { fetch: noStoreFetch } })
    : null;
}
