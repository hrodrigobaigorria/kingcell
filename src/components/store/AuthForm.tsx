'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/browser';
import s from './store.module.css';

export default function AuthForm() {
  const router = useRouter();
  const sb = supabaseBrowser();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  if (!sb) {
    return (
      <div className={s.authBox}>
        <p className={s.fErr}>Las cuentas no están disponibles en este momento.</p>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErr('');
    setInfo('');
    try {
      if (mode === 'login') {
        const { error } = await sb!.auth.signInWithPassword({ email: email.trim(), password: pass });
        if (error) {
          setErr('Email o contraseña incorrectos.');
          return;
        }
        router.refresh();
      } else {
        if (pass.length < 6) {
          setErr('La contraseña debe tener al menos 6 caracteres.');
          return;
        }
        const { data, error } = await sb!.auth.signUp({ email: email.trim(), password: pass });
        if (error) {
          setErr(error.message);
          return;
        }
        if (data.session) router.refresh();
        else setInfo('Te enviamos un email para confirmar tu cuenta. Revisá tu casilla.');
      }
    } catch {
      setErr('Error de conexión. Probá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.authBox}>
      <div className={s.authTabs}>
        <button type="button" className={mode === 'login' ? s.authTabOn : ''} onClick={() => setMode('login')}>
          Ingresar
        </button>
        <button type="button" className={mode === 'register' ? s.authTabOn : ''} onClick={() => setMode('register')}>
          Crear cuenta
        </button>
      </div>

      <form onSubmit={submit} className={s.coFields}>
        <div>
          <label className={s.fLabel}>Email</label>
          <input className={s.fInput} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className={s.fLabel}>Contraseña</label>
          <input className={s.fInput} type="password" value={pass} onChange={(e) => setPass(e.target.value)} required />
        </div>
        {err && <p className={s.fErr}>{err}</p>}
        {info && <p className={s.fOk}>{info}</p>}
        <button type="submit" className={s.fBtn} disabled={busy}>
          {busy ? '...' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}
        </button>
      </form>
    </div>
  );
}
