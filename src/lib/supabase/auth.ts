import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

// Cliente de auth server-side (lee la sesión del cliente desde cookies -> RLS por usuario).
export function serverAuthClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  const store = cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return store.getAll();
      },
      setAll(list) {
        // En Server Components cookies() es de solo lectura -> no-op (el refresh lo hace el navegador).
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          /* ignore */
        }
      },
    },
  });
}

export async function getServerUser(): Promise<{ id: string; email: string } | null> {
  const sb = serverAuthClient();
  if (!sb) return null;
  const { data } = await sb.auth.getUser();
  const u = data?.user;
  return u ? { id: u.id, email: u.email || '' } : null;
}
