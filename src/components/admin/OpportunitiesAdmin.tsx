'use client';

import { useState } from 'react';
import { money } from '@/lib/format';
import type { Opportunity } from '@/lib/import/opportunities';
import s from '@/app/admin/admin.module.css';

const DEMAND: Record<string, { label: string; bg: string; color: string }> = {
  alta: { label: 'Demanda alta', bg: 'var(--green-tint)', color: 'var(--green)' },
  media: { label: 'Demanda media', bg: 'var(--amber-tint)', color: 'var(--amber)' },
  baja: { label: 'Demanda baja', bg: 'var(--surface-2, #f1f3f7)', color: 'var(--ink3)' },
};

export default function OpportunitiesAdmin({ initial, aiOn }: { initial: Opportunity[]; aiOn: boolean }) {
  const [items, setItems] = useState<Opportunity[]>(initial);
  const [niche, setNiche] = useState('');
  const [dolar, setDolar] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [trends, setTrends] = useState<string[]>([]);
  const [trendsBusy, setTrendsBusy] = useState(false);
  const [trendsLoaded, setTrendsLoaded] = useState(false);

  async function doGenerate(nicheValue: string) {
    if (busy || !nicheValue.trim()) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/opportunities', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ niche: nicheValue, dolar: Number(dolar) || 0 }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || 'No se pudo generar');
        return;
      }
      setItems((prev) => [...(j.opportunities || []), ...prev]);
    } catch {
      setErr('Error de conexión');
    } finally {
      setBusy(false);
    }
  }

  function generate(e: React.FormEvent) {
    e.preventDefault();
    doGenerate(niche);
  }

  async function loadTrends() {
    if (trendsBusy) return;
    setTrendsBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/trends');
      const j = await r.json();
      setTrends(j?.trends || []);
      setTrendsLoaded(true);
    } catch {
      setErr('No se pudieron traer las tendencias');
    } finally {
      setTrendsBusy(false);
    }
  }

  function analyzeTrend(t: string) {
    setNiche(t);
    doGenerate(t);
  }

  async function del(id: number) {
    const prev = items;
    setItems((xs) => xs.filter((x) => x.id !== id));
    if (id > 0) {
      const r = await fetch(`/api/admin/opportunities/${id}`, { method: 'DELETE' }).catch(() => null);
      if (!r || !r.ok) setItems(prev);
    }
  }

  async function clearAll() {
    if (!confirm('¿Borrar todas las oportunidades guardadas?')) return;
    const prev = items;
    setItems([]);
    const r = await fetch('/api/admin/opportunities', { method: 'DELETE' }).catch(() => null);
    if (!r || !r.ok) setItems(prev);
  }

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className={s.card}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 750 }}>Tendencias de MercadoLibre</div>
            <p style={{ color: 'var(--ink2)', fontSize: 13, margin: '4px 0 0' }}>
              Lo que más se busca hoy en MercadoLibre Argentina, filtrado a tecnología. Tocá una para analizarla como oportunidad.
            </p>
          </div>
          <button type="button" className={s.btn} onClick={loadTrends} disabled={trendsBusy}>
            {trendsBusy ? 'Cargando…' : trendsLoaded ? 'Actualizar' : 'Ver tendencias'}
          </button>
        </div>
        {trendsLoaded && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
            {trends.length === 0 ? (
              <span className={s.empty}>No se pudieron traer tendencias ahora. Probá de nuevo más tarde.</span>
            ) : (
              trends.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => analyzeTrend(t)}
                  disabled={busy}
                  title={`Analizar "${t}" como oportunidad`}
                  style={{ padding: '7px 13px', borderRadius: 999, border: '1px solid var(--line)', background: 'var(--accent-tint)', color: 'var(--accent)', fontSize: 13, fontWeight: 600, cursor: busy ? 'wait' : 'pointer' }}
                >
                  {t}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <form className={s.card} onSubmit={generate}>
        <div style={{ fontSize: 15, fontWeight: 750, marginBottom: 4 }}>Buscar oportunidades de importación</div>
        <p style={{ color: 'var(--ink2)', fontSize: 13, margin: '0 0 14px' }}>
          Escribí un rubro y la IA propone productos para importar y revender, con margen estimado y link para
          verificar el precio en Alibaba. Son <b>estimaciones</b> para investigar, no datos exactos.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px auto', gap: 10, alignItems: 'end' }}>
          <label>
            <span className={s.workspaceLabel}>Rubro o tipo de producto</span>
            <input className={s.input} style={{ marginTop: 4 }} value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="Ej. accesorios de celular, audio, iluminación LED" />
          </label>
          <label>
            <span className={s.workspaceLabel}>Dólar de ref. (opcional)</span>
            <input className={s.input} style={{ marginTop: 4 }} type="number" min="0" value={dolar} onChange={(e) => setDolar(e.target.value)} placeholder="Ej. 1200" />
          </label>
          <button type="submit" className={s.add} disabled={busy || !aiOn}>
            {busy ? 'Analizando...' : 'Buscar oportunidades'}
          </button>
        </div>
        {!aiOn && <div className={s.err} style={{ marginTop: 10 }}>Falta configurar OPENAI_API_KEY para usar la IA.</div>}
        {err && <div className={s.err} style={{ marginTop: 10 }}>{err}</div>}
      </form>

      {items.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--ink2)', fontSize: 13 }}>{items.length} oportunidades · ordenadas por margen</span>
          <button type="button" className={s.lnkdel} onClick={clearAll}>Borrar todas</button>
        </div>
      )}

      {items.length === 0 ? (
        <div className={s.card}><div className={s.empty}>Todavía no buscaste oportunidades. Escribí un rubro arriba y dale a &quot;Buscar&quot;.</div></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
          {items.map((o) => {
            const d = DEMAND[o.ml_demand] || DEMAND.media;
            return (
              <div key={o.id} className={s.card} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <b style={{ fontSize: 15, lineHeight: 1.3 }}>{o.title}</b>
                  <span style={{ background: d.bg, color: d.color, fontSize: 11, fontWeight: 750, padding: '3px 9px', borderRadius: 999, whiteSpace: 'nowrap' }}>{d.label}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                  <span style={{ fontSize: 26, fontWeight: 800, color: o.margin_pct >= 50 ? 'var(--green)' : 'var(--ink)' }}>{o.margin_pct}%</span>
                  <span style={{ fontSize: 12.5, color: 'var(--ink3)' }}>margen estimado</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--ink2)', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', padding: '9px 0' }}>
                  <span>Costo est.: <b style={{ color: 'var(--ink)' }}>{money(o.supplier_price)}</b></span>
                  <span>Venta est.: <b style={{ color: 'var(--ink)' }}>{money(o.ml_price)}</b></span>
                </div>
                {o.note && <p style={{ fontSize: 12.5, color: 'var(--ink2)', lineHeight: 1.5, margin: 0 }}>{o.note}</p>}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 4 }}>
                  <a href={o.source_url} target="_blank" rel="noopener" className={s.btn} style={{ textDecoration: 'none' }}>Ver en Alibaba →</a>
                  <button type="button" className={s.lnkdel} onClick={() => del(o.id)}>Quitar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
