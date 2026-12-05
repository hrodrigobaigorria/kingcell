'use client';

import { useCallback, useEffect, useState } from 'react';
import s from '@/app/admin/admin.module.css';

type Result = { url: string; thumb: string; source: string; title: string };

export default function ImageSearchPicker({
  initialQuery,
  onPick,
  onClose,
}: {
  initialQuery: string;
  onPick: (url: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState(initialQuery || '');
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [picking, setPicking] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const run = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch(`/api/admin/image-search?q=${encodeURIComponent(q.trim())}`);
      const j = await r.json();
      const list: Result[] = j?.results || [];
      setResults(list);
      if (!list.length) setErr('Sin resultados. Probá con otras palabras.');
    } catch {
      setErr('Error buscando. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery.trim()) run(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function pick(r: Result) {
    if (picking) return;
    setPicking(r.url);
    setErr('');
    try {
      const resp = await fetch('/api/admin/image-rehost', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: r.url }),
      });
      const j = await resp.json();
      if (!resp.ok || !j.url) {
        setErr(j?.error || 'No se pudo guardar esa imagen. Probá con otra.');
        return;
      }
      onPick(j.url);
      onClose();
    } catch {
      setErr('Error guardando la imagen. Probá con otra.');
    } finally {
      setPicking(null);
    }
  }

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,25,.55)', zIndex: 200, display: 'grid', placeItems: 'center', padding: 20 }}
      onClick={(e) => e.target === e.currentTarget && !picking && onClose()}
    >
      <div style={{ background: 'var(--surface)', borderRadius: 14, width: 'min(780px, 96vw)', maxHeight: '88vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 30px 70px -20px rgba(0,0,0,.5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', borderBottom: '1px solid var(--line)' }}>
          <b style={{ fontSize: 16 }}>Elegí una imagen del producto</b>
          <button type="button" className={s.lnkdel} onClick={onClose} disabled={!!picking} aria-label="Cerrar">✕</button>
        </div>

        <form
          style={{ display: 'flex', gap: 8, padding: '14px 18px', borderBottom: '1px solid var(--line)' }}
          onSubmit={(e) => {
            e.preventDefault();
            run(query);
          }}
        >
          <input className={s.input} style={{ flex: 1 }} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ej. iPhone 15 Pro titanio" autoFocus />
          <button type="submit" className={s.add} disabled={busy || !query.trim()}>{busy ? 'Buscando…' : 'Buscar'}</button>
        </form>

        <div style={{ padding: 18, overflowY: 'auto' }}>
          {err && <div className={s.err} style={{ marginBottom: 12 }}>{err}</div>}
          {results.length === 0 ? (
            <div className={s.empty}>{busy ? 'Buscando imágenes…' : 'Escribí qué buscar y dale a Buscar.'}</div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 12 }}>
              {results.map((r, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(r)}
                  disabled={!!picking}
                  title={`${r.title}\n${r.source}`}
                  style={{ position: 'relative', padding: 0, border: '1px solid var(--line)', borderRadius: 10, overflow: 'hidden', cursor: picking ? 'wait' : 'pointer', background: 'var(--surface-2, #f1f3f7)', display: 'flex', flexDirection: 'column', opacity: picking && picking !== r.url ? 0.5 : 1 }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={r.thumb} alt={r.title} loading="lazy" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', display: 'block' }} />
                  <span style={{ fontSize: 10.5, color: 'var(--ink3)', padding: '5px 7px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.source}</span>
                  {picking === r.url && (
                    <span style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,.7)', display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>Guardando…</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div style={{ padding: '11px 18px', borderTop: '1px solid var(--line)', fontSize: 12, color: 'var(--ink3)', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <span>Al elegir, la imagen se guarda en tu tienda. Revisá que tengas derecho a usarla.</span>
          <a href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query || 'producto')}`} target="_blank" rel="noopener" style={{ color: 'var(--accent)', fontWeight: 650, whiteSpace: 'nowrap' }}>Buscar en Google ↗</a>
        </div>
      </div>
    </div>
  );
}
