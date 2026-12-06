'use client';

import { useCallback, useEffect, useState } from 'react';
import s from '@/app/admin/admin.module.css';

type Result = { url: string; thumb: string; source: string; title: string };

// Selector de fotos del producto: se eligen VARIAS en orden (la 1ª = principal, el resto
// secundarias). Al guardar, re-hostea todas a la tienda y devuelve { image, images }.
export default function ImageSearchPicker({
  initialQuery,
  onPick,
  onClose,
}: {
  initialQuery: string;
  onPick: (sel: { image: string; images: string[] }) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState(initialQuery || '');
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]); // urls en orden de selección
  const [saving, setSaving] = useState<string>(''); // texto de progreso mientras re-hostea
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

  function toggle(url: string) {
    if (saving) return;
    setErr('');
    setSelected((cur) => (cur.includes(url) ? cur.filter((u) => u !== url) : [...cur, url]));
  }

  async function rehost(url: string): Promise<string | null> {
    try {
      const resp = await fetch('/api/admin/image-rehost', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const j = await resp.json();
      return resp.ok && j.url ? j.url : null;
    } catch {
      return null;
    }
  }

  async function confirm() {
    if (!selected.length || saving) return;
    setErr('');
    const out: string[] = [];
    for (let i = 0; i < selected.length; i++) {
      setSaving(`Guardando ${i + 1}/${selected.length}…`);
      const u = await rehost(selected[i]);
      if (u) out.push(u);
    }
    setSaving('');
    if (!out.length) {
      setErr('No se pudo guardar ninguna imagen. Probá con otras.');
      return;
    }
    onPick({ image: out[0], images: out.slice(1) });
    onClose();
  }

  const roleLabel = (i: number) => (i === 0 ? 'Principal' : `Secundaria ${i}`);

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(10,15,25,.55)', zIndex: 200, display: 'grid', placeItems: 'center', padding: 20 }}
      onClick={(e) => e.target === e.currentTarget && !saving && onClose()}
    >
      <div style={{ background: 'var(--surface)', borderRadius: 14, width: 'min(820px, 96vw)', maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 30px 70px -20px rgba(0,0,0,.5)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px', borderBottom: '1px solid var(--line)' }}>
          <div>
            <b style={{ fontSize: 16 }}>Elegí las fotos del producto</b>
            <div style={{ fontSize: 12.5, color: 'var(--ink3)', marginTop: 2 }}>Tocá para elegir. La 1ª es la <b>principal</b>; sumá al menos 2 secundarias (mínimo 3 en total).</div>
          </div>
          <button type="button" className={s.lnkdel} onClick={onClose} disabled={!!saving} aria-label="Cerrar">✕</button>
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
              {results.map((r, i) => {
                const idx = selected.indexOf(r.url);
                const on = idx >= 0;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggle(r.url)}
                    disabled={!!saving}
                    title={`${r.title}\n${r.source}`}
                    style={{ position: 'relative', padding: 0, border: `2px solid ${on ? 'var(--accent)' : 'var(--line)'}`, borderRadius: 10, overflow: 'hidden', cursor: saving ? 'wait' : 'pointer', background: 'var(--surface-2, #f1f3f7)', display: 'flex', flexDirection: 'column' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={r.thumb} alt={r.title} loading="lazy" style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', display: 'block' }} />
                    <span style={{ fontSize: 10.5, color: 'var(--ink3)', padding: '5px 7px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.source}</span>
                    {on && (
                      <span style={{ position: 'absolute', top: 6, left: 6, background: 'var(--accent)', color: '#fff', fontSize: 10.5, fontWeight: 700, padding: '3px 7px', borderRadius: 999 }}>{roleLabel(idx)}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ padding: '12px 18px', borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12.5, color: selected.length >= 3 ? 'var(--ink2)' : 'var(--deal)', fontWeight: 600 }}>
            {saving || (selected.length === 0 ? 'Ninguna elegida' : `${selected.length} elegida${selected.length > 1 ? 's' : ''}${selected.length < 3 ? ' · elegí al menos 3' : ''}`)}
          </span>
          <button type="button" className={s.add} onClick={confirm} disabled={!!saving || selected.length === 0}>
            {saving ? 'Guardando…' : `Usar ${selected.length || ''} foto${selected.length === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
