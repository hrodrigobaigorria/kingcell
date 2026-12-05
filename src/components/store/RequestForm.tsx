'use client';

import { useState } from 'react';
import s from './store.module.css';

export default function RequestForm({
  type,
  okMessage,
  showOrder = true,
  messageLabel = 'Mensaje',
}: {
  type: 'arrepentimiento' | 'queja' | 'contacto';
  okMessage: string;
  showOrder?: boolean;
  messageLabel?: string;
}) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !contact.trim()) {
      setErr('Completá tu nombre y un medio de contacto.');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/forms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type, name, contact, order_ref: order, message, website }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(j.error || 'No se pudo enviar. Probá de nuevo.');
        return;
      }
      setDone(true);
    } catch {
      setErr('Error de conexión.');
    } finally {
      setBusy(false);
    }
  }

  if (done) return <div className={s.fOk}>{okMessage}</div>;

  return (
    <form className={s.form} onSubmit={submit}>
      {err && <div className={s.fErr}>{err}</div>}
      <div>
        <label className={s.fLabel}>Nombre y apellido</label>
        <input className={s.fInput} value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div>
        <label className={s.fLabel}>Email o teléfono</label>
        <input className={s.fInput} value={contact} onChange={(e) => setContact(e.target.value)} />
      </div>
      {showOrder && (
        <div>
          <label className={s.fLabel}>Número de pedido (si lo tenés)</label>
          <input className={s.fInput} value={order} onChange={(e) => setOrder(e.target.value)} />
        </div>
      )}
      <div>
        <label className={s.fLabel}>{messageLabel}</label>
        <textarea className={s.fArea} value={message} onChange={(e) => setMessage(e.target.value)} />
      </div>
      <input className={s.honey} tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden="true" />
      <button className={s.fBtn} disabled={busy}>{busy ? 'Enviando…' : 'Enviar solicitud'}</button>
    </form>
  );
}
