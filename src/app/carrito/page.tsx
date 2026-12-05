import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import CartView from '@/components/store/CartView';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = { title: 'Carrito', robots: { index: false } };

export default function CartPage() {
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <h1 className={s.pageH1}>Tu carrito</h1>
        <CartView />
      </main>
      <StoreFooter />
    </>
  );
}
