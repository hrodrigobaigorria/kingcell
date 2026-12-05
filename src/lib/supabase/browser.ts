'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

// Cliente de auth del navegador (cuentas de cliente). Guarda la sesión en cookies
// para que el server la lea. Null si no hay env -> la UI de cuenta muestra aviso.
let _c: SupabaseClient | null | undefined;
export function supabaseBrowser(): SupabaseClient | null {
  if (_c !== undefined) return _c;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  _c = url && key ? createBrowserClient(url, key) : null;
  return _c;
}
