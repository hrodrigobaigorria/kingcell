import type { Metadata } from 'next';
import StoreHeader from '@/components/store/StoreHeader';
import StoreFooter from '@/components/store/StoreFooter';
import s from '@/components/store/store.module.css';

export const metadata: Metadata = {
  title: 'Política de privacidad',
  description: 'Cómo Kingcell trata y protege tus datos personales.',
};

export default function PrivacidadPage() {
  return (
    <>
      <StoreHeader />
      <main className={s.wrap}>
        <article className={s.doc}>
          <h1>Política de privacidad</h1>
          <p className={s.upd}>Última actualización: diciembre de 2026</p>

          <p>
            En Kingcell protegemos tus datos personales conforme a la Ley 25.326 de Protección de los Datos
            Personales. Esta política explica qué datos recolectamos, con qué finalidad y cuáles son tus
            derechos.
          </p>

          <h2>Datos que recolectamos</h2>
          <ul>
            <li>Datos de contacto (nombre, email, teléfono) para gestionar tu cuenta y tus pedidos.</li>
            <li>Datos de envío (dirección) para entregarte tus compras.</li>
            <li>Datos de navegación y compra para mejorar tu experiencia y recomendarte productos.</li>
          </ul>
          <p>
            No almacenamos datos completos de tarjetas: los pagos se procesan a través de plataformas de pago
            externas y seguras.
          </p>

          <h2>Finalidad</h2>
          <p>
            Usamos tus datos para procesar y entregar tus pedidos, brindarte atención, cumplir obligaciones
            legales y, si lo autorizás, enviarte novedades y ofertas. No vendemos tus datos a terceros.
          </p>

          <h2>Tus derechos</h2>
          <p>
            Podés acceder, rectificar, actualizar o solicitar la supresión de tus datos en cualquier momento
            escribiéndonos desde la sección de ayuda. El titular de los datos tiene la facultad de ejercer el
            derecho de acceso de forma gratuita a intervalos no inferiores a seis meses, salvo interés legítimo.
          </p>
          <p>
            La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, órgano de control de la Ley 25.326, tiene la
            atribución de atender las denuncias y reclamos relacionados con el incumplimiento de las normas sobre
            protección de datos personales.
          </p>

          <h2>Cookies</h2>
          <p>
            Utilizamos cookies técnicas necesarias para el funcionamiento del sitio y, con tu consentimiento,
            cookies para mejorar la experiencia y personalizar recomendaciones. Podés gestionar las cookies desde
            tu navegador.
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
