import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import RequestForm from '@/components/store/RequestForm';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = {
  title: 'Libro de quejas online',
  description: 'Dejá tu reclamo. Cumplimos con el Libro de Quejas Online obligatorio para el comercio electrónico.',
};

export default function LibroQuejasPage() {
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <article className={s.doc}>
          <h1>Libro de quejas online</h1>
          <p className={s.upd}>Resolución 616/2021 · Defensa del Consumidor</p>
          <p>
            Si tenés un reclamo, dejanos tu queja acá y la vamos a responder a la brevedad. También podés
            realizar tu reclamo ante la autoridad de aplicación a través de la{' '}
            <a href="https://autogestion.produccion.gob.ar/consumidores" target="_blank" rel="noopener">
              Ventanilla Única Federal de Defensa del Consumidor
            </a>
            .
          </p>
          <RequestForm
            type="queja"
            messageLabel="Contanos tu reclamo"
            okMessage="Registramos tu reclamo. Te vamos a responder a la brevedad al contacto que dejaste."
          />
        </article>
      </main>
      <StoreFooter />
    </>
  );
}
