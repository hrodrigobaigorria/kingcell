import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin/session';
import AdminShell from '@/components/admin/AdminShell';
import s from '@/app/admin/admin.module.css';

export const metadata: Metadata = { title: 'Pedidos', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function PedidosPage() {
  if (!isAdmin()) redirect('/admin/login');
  return (
    <AdminShell>
      <div className={s.card}>
        <div className={s.soon}>
          <b>Pedidos online, próximamente</b>
          <p>
            Esta sección se activa cuando conectemos Mercado Pago (etapa 4): vas a ver cada pedido, su estado y
            el pago. Por ahora los pedidos llegan por WhatsApp desde el carrito de la tienda.
          </p>
        </div>
      </div>
    </AdminShell>
  );
}
