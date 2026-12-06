'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { money } from '@/lib/format';
import type { Opportunity } from '@/lib/import/opportunities';
import { mergeOpportunities, selectOpportunities } from '@/lib/import/opportunity-view';
import Icon from './AdminIcon';
import s from './opportunities.module.css';

const SUGGESTIONS = ['Accesorios de celular', 'Audio', 'Gaming', 'Smart home'];
const DEMAND: Record<string, { label: string; rank: number }> = {
  alta: { label: 'Demanda alta', rank: 3 },
  media: { label: 'Demanda media', rank: 2 },
  baja: { label: 'Demanda baja', rank: 1 },
};

export default function OpportunitiesAdmin({ initial, aiOn }: { initial: Opportunity[]; aiOn: boolean }) {
  const [items, setItems] = useState<Opportunity[]>(initial);
  const [niche, setNiche] = useState('');
  const [dolar, setDolar] = useState('');
  const [busy, setBusy] = useState(false);
  const [submittedNiche, setSubmittedNiche] = useState('');
  const [err, setErr] = useState('');
  const [trends, setTrends] = useState<string[]>([]);
  const [trendsBusy, setTrendsBusy] = useState(false);
  const [trendsLoaded, setTrendsLoaded] = useState(false);
  const [trendsError, setTrendsError] = useState('');
  const [query, setQuery] = useState('');
  const [demand, setDemand] = useState('all');
  const [sort, setSort] = useState('margin');
  const [deleteTarget, setDeleteTarget] = useState<number | 'all' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const nicheRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const requestLock = useRef(false);

  const filtered = useMemo(() => selectOpportunities(items, query, demand, sort), [items, query, demand, sort]);
  const highDemand = items.filter(o => o.ml_demand === 'alta').length;
  const averageMargin = items.length ? Math.round(items.reduce((sum, o) => sum + o.margin_pct, 0) / items.length) : 0;

  useEffect(() => {
    if (deleteTarget === null) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) setDeleteTarget(null);
      if (e.key === 'Tab') {
        const buttons = dialogRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
        const first = buttons?.[0], last = buttons?.[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', onKey); previous?.focus(); };
  }, [deleteTarget, deleting]);

  function chooseNiche(value: string) {
    setNiche(value);
    setErr('');
    nicheRef.current?.focus();
  }

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    const value = niche.trim();
    if (requestLock.current || !value || !aiOn || deleting) return;
    requestLock.current = true;
    setBusy(true);
    setSubmittedNiche(value);
    setErr('');
    try {
      const r = await fetch('/api/admin/opportunities', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ niche: value, dolar: Number(dolar) || 0 }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || 'No pudimos completar el análisis. Probá nuevamente.');
      const incoming: Opportunity[] = Array.isArray(j.opportunities) ? j.opportunities : [];
      if (!incoming.length) throw new Error('No encontramos propuestas para este rubro. Probá con una búsqueda más específica.');
      setItems(prev => mergeOpportunities(prev, incoming));
      setQuery(''); setDemand('all'); setSort('margin');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Error de conexión. Probá nuevamente.');
    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  }

  async function loadTrends() {
    if (trendsBusy) return;
    setTrendsBusy(true); setTrendsError('');
    try {
      const r = await fetch('/api/admin/trends');
      const j = await r.json();
      if (!r.ok) throw new Error(j?.error || 'No pudimos cargar las tendencias. Intentá nuevamente.');
      setTrends(Array.isArray(j.trends) ? j.trends.filter((t: unknown): t is string => typeof t === 'string') : []);
      setTrendsLoaded(true);
    } catch (error) {
      setTrendsError(error instanceof Error ? error.message : 'No pudimos cargar las tendencias. Intentá nuevamente.');
    } finally { setTrendsBusy(false); }
  }

  function askDelete(target: number | 'all') {
    setDeleteError(''); setDeleteTarget(target);
  }

  async function confirmDelete() {
    if (deleting || deleteTarget === null || busy) return;
    const target = deleteTarget;
    setDeleting(true); setDeleteError('');
    try {
      if (target === 'all' || target > 0) {
        const r = await fetch(target === 'all' ? '/api/admin/opportunities' : `/api/admin/opportunities/${target}`, { method: 'DELETE' });
        if (!r.ok) throw new Error('No se pudo eliminar. Tus oportunidades siguen guardadas.');
      }
      setItems(prev => target === 'all' ? [] : prev.filter(o => o.id !== target));
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : 'Error de conexión. Probá nuevamente.');
    } finally { setDeleting(false); }
  }

  return (
    <div className={s.workspace}>
      <div className={s.intro}>
        <div><span className={s.eyebrow}>EXPLORÁ. COMPARÁ. ELEGÍ.</span><h2>Tu próxima oportunidad empieza acá.</h2><p>Descubrí productos para ampliar tu catálogo y compará su potencial de reventa.</p></div>
        <span className={s.assistantBadge}><Icon name="sparkles" />Asistente de importación</span>
      </div>

      <div className={s.discovery}>
        <form className={s.searchCard} onSubmit={generate} aria-labelledby="opportunity-search-title" aria-busy={busy}>
          <div className={s.cardHeading}><span className={s.headingIcon}><Icon name="search" /></span><div><h3 id="opportunity-search-title">¿Qué te gustaría importar?</h3><p>Empezá por un rubro, un producto o una idea.</p></div></div>
          <label className={s.field} htmlFor="opportunity-niche">Rubro o tipo de producto</label>
          <div className={s.nicheInput}><Icon name="search" /><input id="opportunity-niche" ref={nicheRef} value={niche} onChange={e => setNiche(e.target.value)} placeholder="Ej.: cargadores rápidos, audio, accesorios MagSafe" maxLength={120} required disabled={busy || deleting} /></div>
          <div className={s.suggestions}><span>Ideas para empezar</span>{SUGGESTIONS.map(t => <button key={t} type="button" disabled={busy || deleting} onClick={() => chooseNiche(t)}>{t}</button>)}</div>
          <div className={s.searchBottom}>
            <div className={s.dollarField}><label className={s.field} htmlFor="opportunity-dollar">Dólar de referencia <small>(opcional)</small></label><div><span>$</span><input id="opportunity-dollar" type="number" min="0" step="any" inputMode="decimal" value={dolar} onChange={e => setDolar(e.target.value)} placeholder="Ej.: 1200" disabled={busy || deleting} aria-describedby="dollar-help" /><span>ARS/USD</span></div></div>
            <button className={s.primary} type="submit" disabled={busy || deleting || !aiOn || !niche.trim()}>{busy ? <><span className={s.spinner} />Analizando…</> : <><Icon name="sparkles" />Buscar oportunidades</>}</button>
          </div>
          <p className={s.fieldHint} id="dollar-help">Si lo dejás vacío, el análisis usa un valor de referencia estimado.</p>
          {!aiOn && <p className={s.error} role="status">El asistente todavía no está configurado. Revisá la conexión de IA en Ajustes.</p>}
          {err && <p className={s.error} role="alert">{err}</p>}
        </form>

        <section className={s.trendsCard} aria-labelledby="trends-title">
          <div className={s.trendsTop}><span className={s.trendsIcon}><Icon name="layers" /></span><span>SEÑALES DEL MERCADO</span></div>
          <h3 id="trends-title">Lo que está<br />en el radar.</h3><p>Explorá tendencias de tecnología en Mercado Libre Argentina para inspirar tu próxima búsqueda.</p>
          <button className={s.trendsButton} type="button" onClick={loadTrends} disabled={trendsBusy}>{trendsBusy ? <><span className={s.spinner} />Consultando tendencias…</> : trendsLoaded ? 'Actualizar tendencias' : 'Explorar tendencias'}<Icon name="search" /></button>
          {trendsError && <p className={s.trendsError} role="alert">{trendsError}</p>}
          {trendsLoaded && <div className={s.trendResults}>
            {trends.length ? <><span>Elegí una para completar tu búsqueda</span><div>{trends.map(t => <button key={t} type="button" onClick={() => chooseNiche(t)} disabled={busy || deleting}>{t}</button>)}</div></> : <p>No hay tendencias disponibles en este momento. Podés buscar un rubro directamente.</p>}
          </div>}
        </section>
      </div>

      {items.length > 0 && <div className={s.metrics} aria-label="Resumen de oportunidades">
        <div><span className={s.metricIcon}><Icon name="layers" /></span><div><span>Oportunidades guardadas</span><b>{items.length}</b></div></div>
        <div><span className={s.metricIcon}><Icon name="tag" /></span><div><span>Con demanda alta estimada</span><b>{highDemand}</b></div></div>
        <div><span className={s.metricIcon}><Icon name="wallet" /></span><div><span>Margen estimado promedio</span><b>{averageMargin}%</b></div></div>
      </div>}

      <section className={s.board} aria-labelledby="opportunity-board-title" aria-busy={busy}>
        <div className={s.boardHeading}><div><h3 id="opportunity-board-title">Tu tablero de oportunidades {items.length > 0 && <span>{items.length}</span>}</h3><p>Las propuestas que vas encontrando, en un solo lugar.</p></div>{items.length > 0 && <button className={s.clearButton} type="button" onClick={() => askDelete('all')} disabled={busy || deleting}><Icon name="trash" />Limpiar tablero</button>}</div>
        {items.length > 0 && <div className={s.toolbar}>
          <div className={s.filterTabs} aria-label="Filtrar por demanda">{[{value:'all',label:'Todas'},{value:'alta',label:'Demanda alta'},{value:'media',label:'Media'},{value:'baja',label:'Baja'}].map(t => <button type="button" key={t.value} aria-pressed={demand === t.value} className={demand === t.value ? s.activeTab : undefined} onClick={() => setDemand(t.value)}>{t.label}</button>)}</div>
          <div className={s.tools}><label className={s.filterSearch}><Icon name="search" /><input aria-label="Buscar en oportunidades" placeholder="Buscar producto o rubro" value={query} onChange={e => setQuery(e.target.value)} /></label><select aria-label="Ordenar oportunidades" value={sort} onChange={e => setSort(e.target.value)}><option value="margin">Mayor margen</option><option value="demand">Mayor demanda</option><option value="recent">Más recientes</option></select></div>
        </div>}
        {busy && <div className={s.analysisStatus} role="status"><span className={s.spinner} /><div><b>Analizando {submittedNiche}</b><span>Estamos preparando las propuestas. Puede demorar unos segundos.</span></div></div>}
        {busy && !items.length ? <div className={s.resultsGrid} aria-hidden="true">{[0,1,2].map(i => <div className={s.skeleton} key={i}><span /><span /><span /></div>)}</div> : !items.length ? <div className={s.emptyBoard}>
          <span className={s.emptyIcon}><Icon name="sparkles" /></span><h4>Las buenas oportunidades se investigan.</h4><p>Elegí un rubro arriba y dejá que el asistente te ayude a encontrar productos para comparar.</p>
          <div className={s.emptySteps}><span><Icon name="search" />Explorá un rubro</span><span><Icon name="wallet" />Compará estimaciones</span><span><Icon name="check" />Verificá el proveedor</span></div>
        </div> : !filtered.length ? <div className={s.noResults}><Icon name="search" /><h4>No hay coincidencias con esos filtros.</h4><p>Probá con otro término o volvé a ver todas tus oportunidades.</p><button type="button" className={s.secondary} onClick={() => {setQuery(''); setDemand('all');}}>Limpiar filtros</button></div> : <>
          <p className={s.resultsCount} aria-live="polite">Mostrando {filtered.length} de {items.length} oportunidades</p>
          <div className={s.resultsGrid}>{filtered.map(o => {
            const d = DEMAND[o.ml_demand] || DEMAND.media;
            return <article className={s.opportunity} key={o.id}>
              <div className={s.opportunityTop}><span className={s.category}>{o.category}</span><span className={`${s.demand} ${o.ml_demand === 'alta' ? s.highDemand : o.ml_demand === 'baja' ? s.lowDemand : s.mediumDemand}`}>{d.label}</span></div>
              <h4>{o.title}</h4>
              <div className={s.margin}><b>{o.margin_pct}<span>%</span></b><span>margen estimado<br /><small>antes de validar costos</small></span></div>
              <dl className={s.prices}><div><dt>Costo estimado</dt><dd>{money(o.supplier_price)}</dd></div><div><dt>Venta estimada</dt><dd>{money(o.ml_price)}</dd></div></dl>
              {o.note && <p className={s.opportunityNote}>{o.note}</p>}
              <div className={s.opportunityFoot}><a className={s.supplierLink} href={o.source_url} target="_blank" rel="noopener noreferrer">Investigar en Alibaba<Icon name="search" /></a><button type="button" className={s.removeButton} onClick={() => askDelete(o.id)} disabled={busy || deleting} aria-label={`Quitar ${o.title}`} title="Quitar oportunidad"><Icon name="trash" /></button></div>
            </article>;
          })}</div>
        </>}
      </section>
      <div className={s.disclaimer}><Icon name="alert" /><p><b>Un punto de partida para investigar.</b> Los precios, la demanda y los márgenes son estimaciones de IA. Verificá el precio real del proveedor, envío, impuestos y comisiones antes de tomar una decisión.</p></div>

      {deleteTarget !== null && <div className={s.scrim} onClick={e => {if (e.target === e.currentTarget && !deleting) setDeleteTarget(null);}}><div ref={dialogRef} className={s.dialog} role="alertdialog" aria-modal="true" aria-labelledby="remove-opportunity-title" aria-describedby="remove-opportunity-description">
        <span className={s.deleteIcon}><Icon name="trash" /></span><h3 id="remove-opportunity-title">{deleteTarget === 'all' ? '¿Limpiar el tablero?' : '¿Quitar esta oportunidad?'}</h3><p id="remove-opportunity-description">{deleteTarget === 'all' ? `Se van a eliminar las ${items.length} oportunidades guardadas.` : items.find(o => o.id === deleteTarget)?.title} Esta acción no se puede deshacer.</p>
        {deleteError && <p className={s.error} role="alert">{deleteError}</p>}<div><button ref={cancelRef} className={s.secondary} type="button" disabled={deleting} onClick={() => setDeleteTarget(null)}>Cancelar</button><button className={s.danger} type="button" disabled={deleting} onClick={confirmDelete}>{deleting ? 'Eliminando…' : 'Eliminar'}</button></div>
      </div></div>}
    </div>
  );
}
