import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import CheckoutView from '@/components/store/CheckoutView';
import { getServerUser } from '@/lib/supabase/auth';
import { mpEnabled } from '@/lib/pay/mercadopago';
import { getShippingConfig } from '@/lib/shipping/store';
import s from '@/components/store/checkout.module.css';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function CheckoutPage() {
  const [user, cfg] = await Promise.all([
    getServerUser().catch(() => null),
    getShippingConfig(),
  ]);
  return (
    <>
      <StoreHeader checkout />
      <main className={s.page}>
        <CheckoutView email={user?.email || ''} mpEnabled={mpEnabled()} cfg={cfg} />
      </main>
      <StoreFooter />
    </>
  );
}
