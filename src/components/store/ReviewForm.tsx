'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import s from './store.module.css';

export default function ReviewForm({ productId }: { productId: number }) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ productId, rating, comment }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || 'No se pudo guardar');
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setErr('Error de conexión');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <p className={s.fOk}>¡Gracias por tu opinión!</p>;

  return (
    <form onSubmit={submit} className={s.reviewForm}>
      <div className={s.starPick}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            className={n <= rating ? s.starOn : s.starOff}
            aria-label={`${n} estrella${n > 1 ? 's' : ''}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        className={s.fArea}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Contanos tu experiencia (opcional)"
      />
      {err && <p className={s.fErr}>{err}</p>}
      <button type="submit" className={s.fBtn} disabled={busy}>
        {busy ? '...' : 'Publicar opinión'}
      </button>
    </form>
  );
}
