'use client';

import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/browser';

// Saludo del header: "Hola, <nombre>" si está logueado, "Hola, Invitado" si no.
// Lee la sesión del cliente y se actualiza al entrar/salir. Linkea a /cuenta.
export default function AccountLink() {
  const [name, setName] = useState<string | null>(null); // null = invitado

  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (active) setName(nameFrom(data.session?.user?.email, data.session?.user?.user_metadata));
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      setName(nameFrom(session?.user?.email, session?.user?.user_metadata));
    });
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const display = cap(name || 'Invitado');

  return (
    <a className="iconbtn acctcol" href="/cuenta">
      <svg viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.8" />
        <path d="M4 20c0-4 4-6 8-6s8 2 8 6" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <span>
        <small>Hola,</small>{display}
      </span>
    </a>
  );
}

function nameFrom(email?: string | null, meta?: Record<string, unknown>): string | null {
  if (!email) return null;
  const metaName = (meta?.name || meta?.full_name) as string | undefined;
  if (metaName && metaName.trim()) return metaName.trim().split(' ')[0];
  return email.split('@')[0];
}

function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
