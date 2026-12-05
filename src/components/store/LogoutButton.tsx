'use client';

import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/browser';
import s from './store.module.css';

export default function LogoutButton() {
  const router = useRouter();
  const sb = supabaseBrowser();
  return (
    <button
      type="button"
      className={s.logoutBtn}
      onClick={async () => {
        await sb?.auth.signOut();
        router.refresh();
      }}
    >
      Cerrar sesión
    </button>
  );
}
