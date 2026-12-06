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
  const [result, setResult] = useState<{ created: number; updated: number; errors: number; total: number; hidden: number } | null>(null);
  // Modo foto: filas extraídas por OCR, editables antes de importar (null = modo Excel).
  const [imgRows, setImgRows] = useState<{ name: string; stock: number; cost: number }[] | null>(null);

  const resolveCat = (raw: string): string | null => {
    const n = normTxt(raw || '');
    if (!n) return null;
    return categories.find((c) => c.id === n || normTxt(c.name) === n)?.id || null;
  };

  const markup: MarkupConfig = { defaultPercent: Number(defPct) || 0, rules, round };

  const built = useMemo(() => {
    if (imgRows) {
      return imgRows
        .map((r) => ({ name: r.name.trim(), cost: Math.max(0, r.cost), brand: '', rawCat: '', stock: r.stock, sku: '', image: '' }))
        .filter((x) => x.name);
    }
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
  }, [data, map, imgRows]);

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

  // Parte la foto en bandas ampliadas (canvas, en el cliente) → más preciso para el OCR.
  function imageToBands(file: File): Promise<string[]> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const ranges = [
          [0, 0.4],
          [0.3, 0.72],
          [0.62, 1],
        ];
        const scale = img.width < 1100 ? 2 : 1;
        const urls = ranges.map(([a, b]) => {
          const sy = Math.floor(img.height * a);
          const sh = Math.floor(img.height * (b - a));
          const canvas = document.createElement('canvas');
          canvas.width = img.width * scale;
          canvas.height = sh * scale;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, sy, img.width, sh, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', 0.9);
        });
        URL.revokeObjectURL(img.src);
        resolve(urls);
      };
      img.onerror = () => reject(new Error('no se pudo leer la imagen'));
      img.src = URL.createObjectURL(file);
    });
  }

  async function onImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setErr('');
    try {
      const bands = await imageToBands(file);
      const r = await fetch('/api/admin/import/image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ bands }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error || 'No se pudo leer la foto');
        return;
      }
      const rows = (j.rows || []) as { name: string; stock: number; cost: number }[];
      setData(null);
      setMap(null);
      setImgRows(rows.map((x) => ({ name: x.name, stock: x.stock || 0, cost: x.cost || 0 })));
      setStep(2);
    } catch {
      setErr('Error leyendo la imagen');
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  }

  function editImgRow(i: number, patch: Partial<{ name: string; stock: number; cost: number }>) {
    setImgRows((rows) => (rows ? rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) : rows));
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
          <h2>Importar productos</h2>
          <p>Subí un Excel o una foto de la lista del proveedor. Definí el margen y cargá todo de una; lo que ya existe actualiza el precio, lo nuevo se crea.</p>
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
            <b>{parsing ? 'Leyendo…' : 'Subí tu Excel (.xlsx)'}</b>
            <span>Hacé clic para elegir el archivo. La primera fila tiene que tener los títulos de las columnas (nombre, costo, etc.).</span>
            <input type="file" accept=".xlsx" onChange={onFile} disabled={parsing || !dbReady} style={{ display: 'none' }} />
          </label>
          <div className={s.impOr}>o</div>
          <label className={s.impDrop}>
            <Icon name="camera" />
            <b>{parsing ? 'Leyendo…' : 'Subí una foto de la lista de precios'}</b>
            <span>Sacale una foto a la lista del proveedor (bien nítida y derecha). La IA lee los productos y sus costos; después revisás y corregís antes de importar.</span>
            <input type="file" accept="image/*" onChange={onImageFile} disabled={parsing || !dbReady} style={{ display: 'none' }} />
          </label>
        </div>
      )}

      {/* ---------- PASO 2 (foto): revisar filas extraídas ---------- */}
      {step === 2 && imgRows && (
        <>
          <div className={s.card}>
            <div className={s.cardHead}>
              <div><h3>1. Revisá lo que leyó la IA</h3><p>Leímos la lista de la foto. <b>Verificá los costos contra la foto</b> y corregí lo que esté mal antes de importar. Lo que ya existe actualiza solo el precio; lo nuevo se crea.</p></div>
              <span className={s.count}>{imgRows.length} productos</span>
            </div>
            <div className={s.impTableWrap}>
              <table className={`${s.table} ${s.impEdit}`}>
                <thead><tr><th>Producto</th><th>Cant.</th><th>Costo</th><th>Precio venta</th><th aria-label="Quitar"></th></tr></thead>
                <tbody>
                  {imgRows.map((r, i) => (
                    <tr key={i}>
                      <td><input className={s.input} value={r.name} onChange={(e) => editImgRow(i, { name: e.target.value })} /></td>
                      <td><input className={s.input} inputMode="numeric" style={{ textAlign: 'center' }} value={String(r.stock)} onChange={(e) => editImgRow(i, { stock: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></td>
                      <td><input className={s.input} inputMode="numeric" value={String(r.cost)} onChange={(e) => editImgRow(i, { cost: Math.max(0, Math.round(Number(e.target.value) || 0)) })} /></td>
                      <td><b>{preview[i] && preview[i].price > 0 ? money(preview[i].price) : <span style={{ color: 'var(--deal)' }}>—</span>}</b></td>
                      <td><button className={s.impDel} onClick={() => setImgRows((rows) => (rows ? rows.filter((_, k) => k !== i) : rows))} aria-label="Quitar fila"><Icon name="trash" /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button className={s.impAddRule} onClick={() => setImgRows((rows) => [...(rows || []), { name: '', stock: 0, cost: 0 }])}>
              <Icon name="plus" /> Agregar fila
            </button>
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><div><h3>2. Margen (markup)</h3><p>El precio de venta se calcula sobre el costo.</p></div></div>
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
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><div><h3>3. Categoría</h3><p>{ai ? 'La IA le asigna a cada producto su categoría (un joystick va a Electrónica, no a Accesorios). Esta es solo la de respaldo si no la detecta.' : 'Los productos de la foto entran con esta categoría (después la ajustás por producto).'}</p></div></div>
            <label className={s.field} style={{ maxWidth: 320 }}><span>Categoría por defecto</span>
              <select className={s.select} value={defCat} onChange={(e) => setDefCat(e.target.value)}>
                {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
              </select>
            </label>
            <p className={s.impHint}>Las fotos de cada producto las agregás después, una por una, desde la lista (filtro «Sin imagen») o con la búsqueda de imágenes.</p>
          </div>

          <div className={s.card}>
            <div className={s.impActions}>
              <button className={s.cancel} onClick={() => { setStep(1); setImgRows(null); setResult(null); }}>Cambiar</button>
              <button className={s.add} disabled={importing || built.length === 0} onClick={doImport}>
                {importing ? 'Importando…' : `Importar ${built.length} productos`}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ---------- PASO 2 (Excel): configurar ---------- */}
      {step === 2 && !imgRows && data && map && (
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
            <h3>
              {result.created > 0 && result.updated > 0
                ? `${result.created} productos nuevos · ${result.updated} con precio actualizado`
                : result.created === 0 && result.updated > 0
                  ? `Actualizaste el precio de ${result.updated} productos`
                  : `Importaste ${result.created} productos`}
            </h3>
            <p>
              {result.updated > 0 && <>En los que ya existían se actualizó solo el precio (se conservó la imagen y lo demás). </>}
              {result.hidden > 0 && <>{result.hidden} quedaron ocultos por no tener precio (cargales el costo y activalos). </>}
              {result.errors > 0 && <>{result.errors} no se pudieron procesar. </>}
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
