import type { Metadata } from 'next';
import { Suspense } from 'react';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import ReturnView from '@/components/store/ReturnView';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = { title: 'Resultado del pago', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default function PagoRetornoPage() {
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <Suspense fallback={<div className={s.okPanel}><p>Verificando el pago...</p></div>}>
          <ReturnView />
        </Suspense>
      </main>
      <StoreFooter />
    </>
  );
}
