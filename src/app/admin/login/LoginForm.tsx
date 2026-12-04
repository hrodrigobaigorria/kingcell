'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import s from '../admin.module.css';

export default function LoginForm() {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        router.replace('/admin');
        router.refresh();
      } else {
        setErr(j.error || 'No se pudo entrar');
      }
    } catch {
      setErr('Error de conexión');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.page}>
      <div className={s.loginWrap}>
        <form className={s.loginCard} onSubmit={submit}>
          <div className={s.brand}>
            <span>Kingcell</span>
            <svg viewBox="0 0 28 28" fill="none">
              <g transform="rotate(14 14 14)">
                <rect x="9" y="3.5" width="12" height="21" rx="3" stroke="currentColor" strokeWidth="2.1" />
                <line x1="12.5" y1="20.3" x2="17.5" y2="20.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
              </g>
            </svg>
          </div>
          <p className={s.sub}>Panel de administración</p>
          {err && <p className={s.err}>{err}</p>}
          <label className={s.field}>
            <span>Contraseña</span>
            <input
              className={s.input}
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoFocus
              autoComplete="current-password"
            />
          </label>
          <button className={s.btn} disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
