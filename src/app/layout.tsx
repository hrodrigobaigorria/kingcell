import type { Metadata, Viewport } from 'next';
import './globals.css';
import { CartProvider } from '@/lib/cart';
import DeviceSymbols from '@/components/DeviceSymbols';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://kingcell.tech';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'Kingcell — Celulares, accesorios y tecnología',
    template: '%s · Kingcell',
  },
  description:
    'La tienda de tecnología con los mejores precios en celulares, accesorios y electrónica. Envío gratis, 12 cuotas sin interés y garantía oficial.',
  openGraph: {
    title: 'Kingcell — Celulares, accesorios y tecnología',
    description:
      'Los mejores precios en celulares, accesorios y electrónica. Envío gratis y 12 cuotas sin interés.',
    type: 'website',
    locale: 'es_AR',
    siteName: 'Kingcell',
  },
};

export const viewport: Viewport = {
  themeColor: '#293139',
  width: 'device-width',
  initialScale: 1,
};

// Aplica el tema guardado ANTES de pintar (evita el flash claro->oscuro).
const THEME_INIT = `(function(){try{var t=localStorage.getItem('kc_theme');if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body>
        <CartProvider>
          <DeviceSymbols />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
