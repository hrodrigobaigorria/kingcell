import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { supabaseAdmin } from '@/lib/supabase/server';
import AdminShell from '@/components/admin/AdminShell';
import s from '@/app/admin/admin.module.css';

export const metadata: Metadata = { title: 'Ajustes', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AjustesPage() {
  if (!isAdmin()) redirect('/admin/login');

  const dbReady = !!supabaseAdmin();
  const wa = !!process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const mp = !!process.env.MP_ACCESS_TOKEN;

  const row = (k: string, desc: string, ok: boolean, okLabel = 'Conectado', noLabel = 'Sin configurar') => (
    <div className={s.srow}>
      <div>
        <div className={s.k}>{k}</div>
        <div className={s.kd}>{desc}</div>
      </div>
      <span className={`${s.pill} ${ok ? s.pillOk : s.pillNo}`}>{ok ? okLabel : noLabel}</span>
    </div>
  );

  return (
    <AdminShell>
      <div className={s.card} style={{ maxWidth: 720 }}>
        <div className={s.rows}>
          {row('Base de datos', 'Productos y stock (Supabase)', dbReady)}
          {row('Fotos de productos', 'Almacenamiento de imágenes (Supabase Storage)', dbReady)}
          {row('WhatsApp', 'Número al que llegan los pedidos del carrito', wa)}
          {row('Pagos online (Mercado Pago)', 'Cobro con tarjeta/efectivo. Etapa 4.', mp, 'Conectado', 'Próximamente')}
          <div className={s.srow}>
            <div>
              <div className={s.k}>Modo “próximamente”</div>
              <div className={s.kd}>La tienda muestra el anuncio al público hasta el 20/12. Vos entrás con tu link.</div>
            </div>
            <a className={`${s.pill} ${s.pillOk}`} href="/?preview=kc7q2z" target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>
              Ver tienda
            </a>
          </div>
        </div>
      </div>
      <p style={{ color: 'var(--ink3)', fontSize: 12.5, marginTop: 14, maxWidth: 720 }}>
        La conexión de la base de datos, el WhatsApp y los pagos se configuran con variables de entorno en Vercel.
      </p>
    </AdminShell>
  );
}
