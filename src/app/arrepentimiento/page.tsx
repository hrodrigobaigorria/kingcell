import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import RequestForm from '@/components/store/RequestForm';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = {
  title: 'Botón de arrepentimiento',
  description: 'Ejercé tu derecho de arrepentimiento dentro de los 10 días de recibida tu compra.',
};

export default function ArrepentimientoPage() {
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <article className={s.doc}>
          <h1>Botón de arrepentimiento</h1>
          <p className={s.upd}>Ley de Defensa del Consumidor 24.240 · Resolución 424/2020</p>
          <p>
            Tenés derecho a arrepentirte de tu compra dentro de los <b>10 días corridos</b> contados desde la
            recepción del producto, sin costo ni responsabilidad alguna, siempre que el producto no haya sido
            usado y conserve su empaque original. Completá el formulario y nos comunicaremos con vos dentro de las
            24 horas para coordinar la devolución y el reintegro.
          </p>
          <RequestForm
            type="arrepentimiento"
            messageLabel="Contanos qué querés devolver (opcional)"
            okMessage="Recibimos tu solicitud de arrepentimiento. Te vamos a contactar dentro de las 24 horas para coordinar la devolución y el reintegro."
          />
        </article>
      </main>
      <StoreFooter />
    </>
  );
}
