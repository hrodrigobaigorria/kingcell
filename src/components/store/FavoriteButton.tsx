'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import s from './store.module.css';

export default function FavoriteButton({
  productId,
  initial,
  loggedIn,
}: {
  productId: number;
  initial: boolean;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [fav, setFav] = useState(initial);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!loggedIn) {
      router.push('/cuenta');
      return;
    }
    if (busy) return;
    setBusy(true);
    const prev = fav;
    setFav(!fav);
    try {
      const r = await fetch('/api/favorites', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ productId }),
      });
      const j = await r.json();
      if (!r.ok) setFav(prev);
      else setFav(!!j.favorite);
    } catch {
      setFav(prev);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`${s.favBtn} ${fav ? s.favBtnOn : ''}`}
      aria-pressed={fav}
      aria-label={fav ? 'Quitar de favoritos' : 'Agregar a favoritos'}
    >
      <svg viewBox="0 0 24 24" fill={fav ? 'currentColor' : 'none'}>
        <path
          d="M12 21s-7-4.35-9.5-8.5C1 9 2.5 5.5 6 5.5c2 0 3.2 1.2 4 2.3.8-1.1 2-2.3 4-2.3 3.5 0 5 3.5 3.5 7C19 16.65 12 21 12 21z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      {fav ? 'Guardado' : 'Guardar'}
    </button>
  );
}
