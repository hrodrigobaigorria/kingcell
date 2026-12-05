import type { Metadata } from 'next';
import Link from 'next/link';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import AuthForm from '@/components/store/AuthForm';
import LogoutButton from '@/components/store/LogoutButton';
import { getServerUser } from '@/lib/supabase/auth';
import { getUserOrders, getUserFavorites } from '@/lib/store/account';
import { money } from '@/lib/format';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = { title: 'Mi cuenta', robots: { index: false } };
export const dynamic = 'force-dynamic';

const STATUS: Record<string, { label: string; cls: string }> = {
  pendiente: { label: 'Pendiente', cls: 'stPend' },
  pagado: { label: 'Pagado', cls: 'stOk' },
  enviado: { label: 'Enviado', cls: 'stSent' },
  entregado: { label: 'Entregado', cls: 'stDone' },
  cancelado: { label: 'Cancelado', cls: 'stCancel' },
};

export default async function AccountPage() {
  const user = await getServerUser().catch(() => null);

  if (!user) {
    return (
      <>
        <StoreHeader />
        <main className={s.wrap}>
          <h1 className={s.pageH1}>Mi cuenta</h1>
          <p className={s.acctIntro}>Ingresá para ver tus pedidos y guardar tus favoritos.</p>
          <AuthForm />
        </main>
        <StoreFooter />
      </>
    );
  }

  const [orders, favorites] = await Promise.all([
    getUserOrders(user.id).catch(() => []),
    getUserFavorites(user.id).catch(() => []),
  ]);

  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <div className={s.acctHead}>
          <div>
            <h1 className={s.pageH1}>Mi cuenta</h1>
            <p className={s.acctGreet}>{user.email}</p>
          </div>
          <LogoutButton />
        </div>

        <section className={s.acctSection}>
          <h2>Mis pedidos</h2>
          {orders.length === 0 ? (
            <p className={s.acctEmpty}>Todavía no tenés pedidos. <Link href="/">Ver productos</Link></p>
          ) : (
            <div className={s.orders}>
              {orders.map((o) => {
                const st = STATUS[o.status] || STATUS.pendiente;
                return (
                  <div key={o.id} className={s.orderCard}>
                    <div className={s.orderTop}>
                      <span className={s.orderId}>Pedido #{o.id}</span>
                      <span className={`${s.statusBadge} ${s[st.cls]}`}>{st.label}</span>
                    </div>
                    <div className={s.orderItems}>
                      {o.items.map((it) => (
                        <span key={it.id}>{it.qty}× {it.name}</span>
                      ))}
                    </div>
                    <div className={s.orderFoot}>
                      <span>{new Date(o.created_at).toLocaleDateString('es-AR')}</span>
                      <b>{money(o.total)}</b>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className={s.acctSection}>
          <h2>Favoritos</h2>
          {favorites.length === 0 ? (
            <p className={s.acctEmpty}>No guardaste productos todavía.</p>
          ) : (
            <div className={s.favGrid}>
              {favorites.map((p) => (
                <Link key={p.id} href={`/producto/${p.slug}`} className={s.favCard}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} />
                  <span className={s.favName}>{p.name}</span>
                  <span className={s.favPrice}>{money(p.price)}</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
      <StoreFooter />
    </>
  );
}
