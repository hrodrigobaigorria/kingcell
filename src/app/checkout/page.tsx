import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import CheckoutView from '@/components/store/CheckoutView';
import { getServerUser } from '@/lib/supabase/auth';
import { mpEnabled } from '@/lib/pay/mercadopago';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const user = await getServerUser().catch(() => null);
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <h1 className={s.pageH1}>Finalizar compra</h1>
        <CheckoutView email={user?.email || ''} mpEnabled={mpEnabled()} />
      </main>
      <StoreFooter />
    </>
  );
}
