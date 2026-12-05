'use client';

import { useState } from 'react';
import type { ShipConfig } from '@/lib/shipping/calc';
import s from '@/app/admin/admin.module.css';

// Mercado Envíos oculto hasta que la cuenta de MP lo tenga habilitado. Prender con NEXT_PUBLIC_ME_ENABLED=1.
const ME_FEATURE = process.env.NEXT_PUBLIC_ME_ENABLED === '1';

export default function ShippingAdmin({ initial }: { initial: ShipConfig }) {
  const [cfg, setCfg] = useState<ShipConfig>(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const setMe = (patch: Partial<ShipConfig['me']>) => setCfg((c) => ({ ...c, me: { ...c.me, ...patch } }));
  const setZone = (i: number, patch: Partial<ShipConfig['zones'][number]>) =>
    setCfg((c) => ({ ...c, zones: c.zones.map((z, j) => (j === i ? { ...z, ...patch } : z)) }));
  const addZone = () =>
    setCfg((c) => ({ ...c, zones: [...c.zones, { id: `z${Date.now()}`, name: '', cost: 0 }] }));
  const delZone = (i: number) => setCfg((c) => ({ ...c, zones: c.zones.filter((_, j) => j !== i) }));

  async function save() {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const r = await fetch('/api/admin/shipping', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(cfg),
      });
      setMsg(r.ok ? 'Guardado ✓' : 'No se pudo guardar');
    } catch {
      setMsg('Error de conexión');
    } finally {
      setBusy(false);
    }
  }

  const lbl: React.CSSProperties = { display: 'block', marginBottom: 4 };

  return (
    <div style={{ display: 'grid', gap: 18, maxWidth: 680 }}>
      {/* Envío propio */}
      <div className={s.card}>
        <div style={{ fontSize: 15, fontWeight: 750, marginBottom: 14 }}>Retiro y envío propio</div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 14, marginBottom: 16, cursor: 'pointer' }}>
          <input type="checkbox" checked={cfg.pickup} onChange={(e) => setCfg((c) => ({ ...c, pickup: e.target.checked }))} />
          Ofrecer <b>retiro en el local</b> (gratis)
        </label>

        <div className={s.workspaceLabel} style={{ marginBottom: 8 }}>Zonas de envío (nombre y costo)</div>
        <div style={{ display: 'grid', gap: 8 }}>
          {cfg.zones.map((z, i) => (
            <div key={z.id} style={{ display: 'grid', gridTemplateColumns: '1fr 130px 34px', gap: 8, alignItems: 'center' }}>
              <input className={s.input} value={z.name} placeholder="Ej. CABA" onChange={(e) => setZone(i, { name: e.target.value })} />
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 10, top: 9, color: 'var(--ink3)', fontSize: 14 }}>$</span>
                <input className={s.input} style={{ paddingLeft: 22 }} type="number" min="0" value={z.cost} onChange={(e) => setZone(i, { cost: Number(e.target.value) })} />
              </div>
              <button type="button" className={s.lnkdel} style={{ padding: 6 }} onClick={() => delZone(i)} aria-label="Quitar zona">✕</button>
            </div>
          ))}
        </div>
        <button type="button" className={s.btn} style={{ marginTop: 10 }} onClick={addZone}>+ Agregar zona</button>

        <div style={{ marginTop: 18 }}>
          <label className={s.workspaceLabel} style={lbl}>Envío gratis a partir de (0 = desactivado)</label>
          <div style={{ position: 'relative', maxWidth: 200 }}>
            <span style={{ position: 'absolute', left: 10, top: 9, color: 'var(--ink3)', fontSize: 14 }}>$</span>
            <input className={s.input} style={{ paddingLeft: 22 }} type="number" min="0" value={cfg.freeOver} onChange={(e) => setCfg((c) => ({ ...c, freeOver: Number(e.target.value) }))} />
          </div>
        </div>
      </div>

      {/* Mercado Envíos (oculto salvo NEXT_PUBLIC_ME_ENABLED=1) */}
      {ME_FEATURE && (
      <div className={s.card}>
        <div style={{ fontSize: 15, fontWeight: 750, marginBottom: 6 }}>Mercado Envíos</div>
        <p style={{ color: 'var(--ink2)', fontSize: 13, margin: '0 0 14px' }}>
          Cuando el cliente paga con Mercado Pago, elige el correo (Correo Argentino, OCA, etc.) y ve el costo dentro
          de Mercado Pago. Requiere tener Mercado Envíos habilitado en la cuenta de MP.
        </p>

        <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: 14, marginBottom: 16, cursor: 'pointer' }}>
          <input type="checkbox" checked={cfg.me.enabled} onChange={(e) => setMe({ enabled: e.target.checked })} />
          Activar <b>Mercado Envíos</b> (en pagos con Mercado Pago)
        </label>

        <div style={{ opacity: cfg.me.enabled ? 1 : 0.5, pointerEvents: cfg.me.enabled ? 'auto' : 'none' }}>
          <div style={{ marginBottom: 14, maxWidth: 220 }}>
            <label className={s.workspaceLabel} style={lbl}>Código postal de origen</label>
            <input className={s.input} value={cfg.me.originZip} placeholder="Ej. 1414" onChange={(e) => setMe({ originZip: e.target.value })} />
          </div>
          <div className={s.workspaceLabel} style={{ marginBottom: 8 }}>Medidas por defecto del paquete</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {([['alto', 'Alto (cm)'], ['ancho', 'Ancho (cm)'], ['largo', 'Largo (cm)'], ['peso', 'Peso (gr)']] as const).map(([k, label]) => (
              <div key={k}>
                <label className={s.workspaceLabel} style={lbl}>{label}</label>
                <input className={s.input} type="number" min="1" value={cfg.me[k]} onChange={(e) => setMe({ [k]: Number(e.target.value) })} />
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button type="button" className={s.add} onClick={save} disabled={busy}>
          {busy ? 'Guardando...' : 'Guardar cambios'}
        </button>
        {msg && <span style={{ fontSize: 14, color: msg.includes('✓') ? 'var(--green)' : 'var(--deal)' }}>{msg}</span>}
      </div>
    </div>
  );
}
