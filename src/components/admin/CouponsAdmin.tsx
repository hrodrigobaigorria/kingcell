'use client';

import { useState } from 'react';
import { money } from '@/lib/format';
import type { AdminCoupon } from '@/lib/admin/coupons';
import type { Category } from '@/lib/types';
import s from '@/app/admin/admin.module.css';

const empty = { code: '', kind: 'percent', value: '', min_amount: '', category: '', max_uses: '', expires_at: '' };

export default function CouponsAdmin({ initial, categories }: { initial: AdminCoupon[]; categories: Category[] }) {
  const [coupons, setCoupons] = useState(initial);
  const [form, setForm] = useState({ ...empty });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...form,
          value: Number(form.value),
          min_amount: Number(form.min_amount || 0),
          max_uses: Number(form.max_uses || 0),
          expires_at: form.expires_at || null,
        }),
      });
      const j = await r.json();
      if (!r.ok) {
        setErr(j?.error || 'No se pudo crear');
        return;
      }
      location.reload();
    } catch {
      setErr('Error de conexión');
    } finally {
      setBusy(false);
    }
  }

  async function toggle(c: AdminCoupon) {
    setCoupons((cs) => cs.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)));
    await fetch(`/api/admin/coupons/${c.id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ active: !c.active }),
    }).catch(() => {});
  }

  async function del(c: AdminCoupon) {
    if (!confirm(`¿Eliminar el cupón ${c.code}?`)) return;
    const prev = coupons;
    setCoupons((cs) => cs.filter((x) => x.id !== c.id));
    const r = await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' }).catch(() => null);
    if (!r || !r.ok) setCoupons(prev);
  }

  const catName = (id: string) => (id ? categories.find((c) => c.id === id)?.name || id : 'Toda la compra');
  const inp: React.CSSProperties = { marginTop: 4 };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <form className={s.card} onSubmit={create}>
        <div style={{ fontSize: 15, fontWeight: 750, marginBottom: 14 }}>Nuevo cupón</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <label>
            <span className={s.workspaceLabel}>Código</span>
            <input className={s.input} style={inp} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="VERANO10" required />
          </label>
          <label>
            <span className={s.workspaceLabel}>Tipo</span>
            <select className={s.select} style={inp} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              <option value="percent">Porcentaje (%)</option>
              <option value="fixed">Monto fijo ($)</option>
            </select>
          </label>
          <label>
            <span className={s.workspaceLabel}>{form.kind === 'percent' ? 'Descuento (%)' : 'Descuento ($)'}</span>
            <input className={s.input} style={inp} type="number" min="0" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} required />
          </label>
          <label>
            <span className={s.workspaceLabel}>Mínimo de compra ($)</span>
            <input className={s.input} style={inp} type="number" min="0" value={form.min_amount} onChange={(e) => setForm({ ...form, min_amount: e.target.value })} placeholder="0" />
          </label>
          <label>
            <span className={s.workspaceLabel}>Categoría</span>
            <select className={s.select} style={inp} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="">Toda la compra</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label>
            <span className={s.workspaceLabel}>Usos máx. (0 = ∞)</span>
            <input className={s.input} style={inp} type="number" min="0" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} placeholder="0" />
          </label>
          <label>
            <span className={s.workspaceLabel}>Vence (opcional)</span>
            <input className={s.input} style={inp} type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          </label>
        </div>
        {err && <div className={s.err} style={{ marginTop: 10 }}>{err}</div>}
        <button type="submit" className={s.add} style={{ marginTop: 14 }} disabled={busy}>
          {busy ? 'Creando...' : 'Crear cupón'}
        </button>
      </form>

      {coupons.length === 0 ? (
        <div className={s.card}><div className={s.empty}>No hay cupones. Creá el primero arriba.</div></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {coupons.map((c) => {
            const expired = c.expires_at && new Date(c.expires_at).getTime() < Date.now();
            return (
              <div key={c.id} className={s.card}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <b style={{ fontSize: 17, letterSpacing: '0.02em' }}>{c.code}</b>
                  <span className={c.active && !expired ? s.pillOk : s.pillNo}>
                    {expired ? 'Vencido' : c.active ? 'Activo' : 'Pausado'}
                  </span>
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, margin: '8px 0 2px' }}>
                  {c.kind === 'percent' ? `${c.value}%` : money(c.value)} OFF
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--ink3)', display: 'flex', flexDirection: 'column', gap: 2, marginTop: 6 }}>
                  <span>{catName(c.category)}</span>
                  {c.min_amount > 0 && <span>Mínimo {money(c.min_amount)}</span>}
                  <span>Usos: {c.uses}{c.max_uses > 0 ? ` / ${c.max_uses}` : ''}</span>
                  {c.expires_at && <span>Vence {new Date(c.expires_at).toLocaleDateString('es-AR')}</span>}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                  <button type="button" className={s.btn} onClick={() => toggle(c)}>
                    {c.active ? 'Pausar' : 'Activar'}
                  </button>
                  <button type="button" className={s.lnkdel} onClick={() => del(c)}>Eliminar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
