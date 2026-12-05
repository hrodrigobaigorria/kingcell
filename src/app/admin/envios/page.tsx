import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import { getShippingConfig } from '@/lib/shipping/store';
import { supabaseAdmin } from '@/lib/supabase/server';
import AdminShell from '@/components/admin/AdminShell';
import ShippingAdmin from '@/components/admin/ShippingAdmin';
import s from '@/app/admin/admin.module.css';

export const metadata: Metadata = { title: 'Envíos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function EnviosPage() {
  if (!isAdmin()) redirect('/admin/login');

  if (!supabaseAdmin()) {
    return (
      <AdminShell>
        <div className={s.card}>
          <div className={s.empty}>Conectá la base de datos para configurar los envíos.</div>
        </div>
      </AdminShell>
    );
  }

  const cfg = await getShippingConfig();
  return (
    <AdminShell>
      <p className={s.pageIntro}>
        Cómo se cobran los envíos en la tienda. El cliente elige una opción en el checkout (retiro, zona o Mercado Envíos).
      </p>
      <ShippingAdmin initial={cfg} />
    </AdminShell>
  );
}
