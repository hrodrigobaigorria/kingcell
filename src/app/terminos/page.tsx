import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = {
  title: 'Términos y condiciones',
  description: 'Términos y condiciones de uso y compra en Kingcell.',
};

export default function TerminosPage() {
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <article className={s.doc}>
          <h1>Términos y condiciones</h1>
          <p className={s.upd}>Última actualización: diciembre de 2026</p>

          <p>
            Estos términos regulan el uso del sitio de Kingcell y la compra de productos a través de él. Al
            navegar o comprar, aceptás estas condiciones. Si no estás de acuerdo, no utilices el sitio.
          </p>

          <h2>1. Productos y precios</h2>
          <p>
            Los precios están expresados en pesos argentinos e incluyen IVA. Nos reservamos el derecho de
            modificar precios y disponibilidad sin previo aviso. El stock se confirma al momento de procesar el
            pedido; si un producto no estuviera disponible, te lo informaremos y podrás optar por otro producto o
            por el reintegro del importe abonado.
          </p>

          <h2>2. Compra y medios de pago</h2>
          <p>
            La compra se perfecciona una vez confirmado el pago. Aceptamos los medios de pago indicados en el
            proceso de compra (tarjetas, transferencia y otros habilitados). Las cuotas sin interés dependen del
            banco y la tarjeta y pueden variar.
          </p>

          <h2>3. Envíos</h2>
          <p>
            Realizamos envíos a todo el país a través de los operadores logísticos disponibles. Los plazos y
            costos se informan antes de finalizar la compra. Los tiempos de entrega son estimados y pueden
            variar por causas ajenas a Kingcell.
          </p>

          <h2>4. Cambios, devoluciones y garantía</h2>
          <p>
            Todos los productos cuentan con garantía legal y, cuando corresponda, garantía del fabricante. Podés
            solicitar cambios o devoluciones por fallas dentro de los plazos legales. Los productos deben estar
            sin uso, en su empaque original y con todos sus accesorios.
          </p>

          <h2>5. Derecho de arrepentimiento</h2>
          <p>
            De acuerdo con la Ley de Defensa del Consumidor (Ley 24.240) y normativa complementaria, tenés
            derecho a arrepentirte de tu compra dentro de los 10 días corridos desde la recepción del producto,
            sin costo ni responsabilidad alguna. Podés ejercerlo desde el{' '}
            <a href="/arrepentimiento">botón de arrepentimiento</a>.
          </p>

          <h2>6. Propiedad intelectual</h2>
          <p>
            Los contenidos del sitio (marcas, logos, textos e imágenes) pertenecen a Kingcell o a sus titulares y
            no pueden reproducirse sin autorización.
          </p>

          <h2>7. Protección de datos</h2>
          <p>
            El tratamiento de tus datos personales se rige por nuestra{' '}
            <a href="/privacidad">Política de privacidad</a>, conforme a la Ley 25.326.
          </p>

          <h2>8. Ley aplicable y reclamos</h2>
          <p>
            Estos términos se rigen por las leyes de la República Argentina. Ante cualquier reclamo podés
            utilizar nuestro <a href="/libro-de-quejas">Libro de quejas online</a> o dirigirte a la autoridad de
            aplicación de Defensa del Consumidor.
          </p>

          <p style={{ marginTop: 28, fontSize: 13, color: 'var(--ink-3)' }}>
            Este texto es una base general y debería ser revisado por un asesor legal antes del lanzamiento.
          </p>
        </article>
      </main>
      <StoreFooter />
    </>
  );
}
