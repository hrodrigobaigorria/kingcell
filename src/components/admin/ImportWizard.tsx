'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { Category } from '@/lib/types';
import { money } from '@/lib/format';
import { salePrice, type MarkupConfig, type MarkupRule, type Rounding } from '@/lib/admin/markup';
import Icon from './AdminIcon';
import s from '@/app/admin/admin.module.css';

type ColMap = {
  name: string | null;
  cost: string | null;
  brand: string | null;
  category: string | null;
  stock: string | null;
  sku: string | null;
  image: string | null;
};
type Parsed = { headers: string[]; rows: Record<string, string>[]; total: number; truncated: boolean; mapping: ColMap; ai: boolean };

const FIELDS: { key: keyof ColMap; label: string; req?: boolean }[] = [
  { key: 'name', label: 'Nombre del producto', req: true },
  { key: 'cost', label: 'Costo', req: true },
  { key: 'brand', label: 'Marca' },
  { key: 'category', label: 'Categoría' },
  { key: 'stock', label: 'Stock' },
  { key: 'sku', label: 'Código / SKU' },
  { key: 'image', label: 'Imagen (URL)' },
];

function toNumber(v: string): number {
  if (!v) return 0;
  let t = String(v).trim().replace(/[^\d.,-]/g, '');
  const hasDot = t.includes('.');
  const hasComma = t.includes(',');
  if (hasDot && hasComma) {
    if (t.lastIndexOf(',') > t.lastIndexOf('.')) t = t.replace(/\./g, '').replace(',', '.');
    else t = t.replace(/,/g, '');
  } else if (hasComma) {
    t = t.replace(/\./g, '').replace(',', '.');
  } else if (hasDot) {
    const parts = t.split('.');
    if (parts.length >= 2 && parts.slice(1).every((p) => p.length === 3)) t = parts.join('');
  }
  const n = parseFloat(t);
  return isNaN(n) ? 0 : n;
}
const normTxt = (x: string) => x.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();

export default function ImportWizard({ categories, dbReady, ai }: { categories: Category[]; dbReady: boolean; ai: boolean }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [parsing, setParsing] = useState(false);
  const [err, setErr] = useState('');
  const [data, setData] = useState<Parsed | null>(null);
  const [map, setMap] = useState<ColMap | null>(null);
  const [defPct, setDefPct] = useState('40');
  const [round, setRound] = useState<Rounding>('none');
  const [rules, setRules] = useState<MarkupRule[]>([]);
  const [autoCat, setAutoCat] = useState(true);
  const [defCat, setDefCat] = useState(categories.find((c) => c.id === 'accesorios')?.id || categories[0]?.id || '');
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; errors: number; total: number; hidden: number } | null>(null);

  const resolveCat = (raw: string): string | null => {
    const n = normTxt(raw || '');
    if (!n) return null;
    return categories.find((c) => c.id === n || normTxt(c.name) === n)?.id || null;
  };

  const markup: MarkupConfig = { defaultPercent: Number(defPct) || 0, rules, round };

  const built = useMemo(() => {
    if (!data || !map || !map.name) return [];
    return data.rows
      .map((r) => ({
        name: (r[map.name!] || '').trim(),
        cost: map.cost ? toNumber(r[map.cost]) : 0,
        brand: map.brand ? (r[map.brand] || '').trim() : '',
        rawCat: map.category ? (r[map.category] || '').trim() : '',
        stock: map.stock ? Math.round(toNumber(r[map.stock])) : 0,
        sku: map.sku ? (r[map.sku] || '').trim() : '',
        image: map.image ? (r[map.image] || '').trim() : '',
      }))
      .filter((x) => x.name);
  }, [data, map]);

  const preview = useMemo(
    () =>
      built.map((b) => {
        const cat = resolveCat(b.rawCat);
        const category = cat || defCat;
        return {
          ...b,
          display: cat ? categories.find((c) => c.id === cat)?.name || cat : 'Automática',
          auto: !cat,
          price: salePrice(Math.max(0, b.cost), { name: b.name, brand: b.brand, category }, markup),
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [built, defPct, round, rules, defCat],
  );

  const noCost = preview.filter((p) => p.price <= 0).length;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch('/api/admin/import/parse', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error || 'No se pudo leer el archivo');
        return;
      }
      setData(j as Parsed);
      setMap((j as Parsed).mapping);
      setAutoCat(Boolean((j as Parsed).ai));
      setStep(2);
    } catch {
      setErr('Error subiendo el archivo');
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  }

  async function doImport() {
    if (!built.length) return;
    setImporting(true);
    setErr('');
    try {
      const rows = built.map((b) => ({
        name: b.name,
        cost: b.cost,
        brand: b.brand,
        category: b.rawCat,
        stock: b.stock,
        sku: b.sku,
        image: b.image,
      }));
      const r = await fetch('/api/admin/import/commit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ rows, markup, defaultCategory: defCat, autoCategorize: autoCat }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error || 'No se pudieron importar los productos');
        return;
      }
      setResult(j);
      setStep(3);
    } catch {
      setErr('Error de conexión al importar');
    } finally {
      setImporting(false);
    }
  }

  const colOptions = data?.headers || [];

  return (
    <>
      <div className={s.pageIntro}>
        <div>
          <span className={s.eyebrow}>CARGA MASIVA</span>
          <h2>Importar productos desde Excel</h2>
          <p>Subí tu lista con los costos, definí el margen por regla y cargá todo de una.</p>
        </div>
      </div>

      {!dbReady && (
        <div className={s.notice}>
          La base de datos no está conectada. Conectá Supabase desde Ajustes para poder importar.
        </div>
      )}
      {err && <div className={`${s.notice} ${s.impErr}`}>{err}</div>}

      {/* ---------- PASO 1: subir ---------- */}
      {step === 1 && (
        <div className={s.card}>
          <label className={s.impDrop}>
            <Icon name="upload" />
            <b>{parsing ? 'Leyendo el archivo…' : 'Subí tu Excel (.xlsx)'}</b>
            <span>Hacé clic para elegir el archivo. La primera fila tiene que tener los títulos de las columnas (nombre, costo, etc.).</span>
            <input type="file" accept=".xlsx" onChange={onFile} disabled={parsing || !dbReady} style={{ display: 'none' }} />
          </label>
        </div>
      )}

      {/* ---------- PASO 2: configurar ---------- */}
      {step === 2 && data && map && (
        <>
          <div className={s.card}>
            <div className={s.cardHead}><div><h3>1. Columnas</h3><p>Verificá que cada dato apunte a la columna correcta de tu Excel. Lo detectamos solo; ajustá si hace falta.</p></div><span className={s.count}>{data.total} filas{data.truncated ? ' (se importan las primeras 5000)' : ''}</span></div>
            <div className={s.impMap}>
              {FIELDS.map((f) => (
                <label key={f.key} className={s.impMapRow}>
                  <span className={s.impMapLabel}>{f.label}{f.req && <em> *</em>}</span>
                  <select className={s.select} value={map[f.key] || ''} onChange={(e) => setMap({ ...map, [f.key]: e.target.value || null })}>
                    <option value="">— ninguna —</option>
                    {colOptions.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            {!map.name && <p className={s.impHint}>Elegí la columna del nombre del producto para continuar.</p>}
            {!map.cost && <p className={s.impHint}>Sin columna de costo, los productos entran sin precio y quedan ocultos hasta que les pongas uno.</p>}
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><div><h3>2. Margen (markup)</h3><p>El precio de venta se calcula sobre el costo. Definí un margen general y, si querés, reglas para grupos de productos.</p></div></div>
            <div className={s.impMarkTop}>
              <label className={s.field}><span>Margen general</span>
                <div className={s.impPct}><input className={s.input} inputMode="numeric" value={defPct} onChange={(e) => setDefPct(e.target.value)} /><em>%</em></div>
              </label>
              <label className={s.field}><span>Redondeo del precio</span>
                <select className={s.select} value={round} onChange={(e) => setRound(e.target.value as Rounding)}>
                  <option value="none">Sin redondeo</option>
                  <option value="10">A la decena ($10)</option>
                  <option value="100">A la centena ($100)</option>
                  <option value="990">Terminación en 990</option>
                </select>
              </label>
            </div>

            <div className={s.impRules}>
              {rules.map((r, i) => (
                <div className={s.impRule} key={i}>
                  <select className={s.select} value={r.type} onChange={(e) => setRules(rules.map((x, k) => (k === i ? { ...x, type: e.target.value as MarkupRule['type'], value: '' } : x)))}>
                    <option value="keyword">Si el nombre contiene</option>
                    <option value="category">Categoría</option>
                    <option value="brand">Marca</option>
                  </select>
                  {r.type === 'category' ? (
                    <select className={s.select} value={r.value} onChange={(e) => setRules(rules.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))}>
                      <option value="">Elegí…</option>
                      {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                    </select>
                  ) : (
                    <input className={s.input} placeholder={r.type === 'brand' ? 'Marca (ej. Samsung)' : 'Palabra (ej. funda)'} value={r.value} onChange={(e) => setRules(rules.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)))} />
                  )}
                  <div className={s.impPct}><input className={s.input} inputMode="numeric" value={String(r.percent)} onChange={(e) => setRules(rules.map((x, k) => (k === i ? { ...x, percent: Number(e.target.value) || 0 } : x)))} /><em>%</em></div>
                  <button className={s.impDel} onClick={() => setRules(rules.filter((_, k) => k !== i))} aria-label="Quitar regla"><Icon name="trash" /></button>
                </div>
              ))}
              <button className={s.impAddRule} onClick={() => setRules([...rules, { type: 'keyword', value: '', percent: Number(defPct) || 40 }])}>
                <Icon name="plus" /> Agregar regla de margen
              </button>
            </div>
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><div><h3>3. Categorías e imágenes</h3><p>Para los productos sin categoría en el Excel.</p></div></div>
            <label className={`${s.check} ${!ai ? s.impDisabled : ''}`}>
              <input type="checkbox" checked={autoCat && ai} disabled={!ai} onChange={(e) => setAutoCat(e.target.checked)} />
              <span><Icon name="sparkles" className={s.impMini} /> Categorizar automáticamente con IA {!ai && <em>(requiere configurar OPENAI_API_KEY)</em>}</span>
            </label>
            <label className={s.field} style={{ maxWidth: 320, marginTop: 10 }}><span>Categoría por defecto (si no se puede deducir)</span>
              <select className={s.select} value={defCat} onChange={(e) => setDefCat(e.target.value)}>
                {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
              </select>
            </label>
            <p className={s.impHint}>Las imágenes se toman de la columna si la mapeaste; si no, podés agregarlas después por producto o con la búsqueda de imágenes.</p>
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><div><h3>Vista previa</h3><p>Así van a quedar. Revisá antes de importar.</p></div><span className={s.count}>{preview.length} productos{noCost > 0 ? ` · ${noCost} sin precio` : ''}</span></div>
            <div className={s.impTableWrap}>
              <table className={s.table}>
                <thead><tr><th>Producto</th><th className={s.hidesm}>Marca</th><th>Categoría</th><th>Costo</th><th>Precio venta</th></tr></thead>
                <tbody>
                  {preview.slice(0, 60).map((p, i) => (
                    <tr key={i}>
                      <td>{p.name}</td>
                      <td className={s.hidesm}>{p.brand || '—'}</td>
                      <td>{p.auto ? <span className={`${s.badge} ${s.tagtop}`}>{p.display}</span> : p.display}</td>
                      <td>{p.cost > 0 ? money(p.cost) : <span style={{ color: 'var(--deal)' }}>—</span>}</td>
                      <td><b>{p.price > 0 ? money(p.price) : <span style={{ color: 'var(--deal)' }}>sin precio</span>}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {preview.length > 60 && <p className={s.impHint}>y {preview.length - 60} productos más…</p>}
            <div className={s.impActions}>
              <button className={s.cancel} onClick={() => { setStep(1); setData(null); setMap(null); setResult(null); }}>Cambiar archivo</button>
              <button className={s.add} disabled={importing || !map.name || preview.length === 0} onClick={doImport}>
                {importing ? 'Importando…' : `Importar ${preview.length} productos`}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ---------- PASO 3: resultado ---------- */}
      {step === 3 && result && (
        <div className={s.card}>
          <div className={s.impDone}>
            <span className={s.impDoneIc}><Icon name="check" /></span>
            <h3>Importaste {result.imported} productos</h3>
            <p>
              {result.hidden > 0 && <>{result.hidden} quedaron ocultos por no tener precio (cargales el costo y activalos). </>}
              {result.errors > 0 && <>{result.errors} no se pudieron importar. </>}
              Ya están en tu catálogo.
            </p>
            <div className={s.impActions}>
              <button className={s.cancel} onClick={() => { setStep(1); setData(null); setMap(null); setResult(null); }}>Importar otro archivo</button>
              <Link className={s.add} href="/admin/productos">Ver productos</Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
