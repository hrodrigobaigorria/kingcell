# Kingcell — Hoja de ruta por fases

Plan de construcción de la tienda, por fases. Cada fase es un bloque cerrado que se despliega y se prueba antes de pasar al siguiente. Lo vamos tildando a medida que avanzamos.

**Avance:** 6 fases hechas · 4 pendientes · 1 continua.

Última actualización: 5 dic 2026.

## Hechas (en producción, kingcell.tech)

### Fase 00 · La tienda online ✅
La base técnica funcionando y en internet.
- [x] Proyecto Next.js + Supabase, desplegado en Vercel
- [x] Dominio propio kingcell.tech
- [x] Modo "próximamente" hasta el 20/12 (el dueño ya ve el avance con el acceso de vista)
- [x] Favicon e identidad, y versión para celular

### Fase 01 · Catálogo y panel de administración ✅
Carga y manejo de productos sin tocar código.
- [x] Catálogo con productos reales y categorías
- [x] Panel admin con KPIs, buscador y menú lateral
- [x] Carga manual uno por uno y carga masiva por Excel
- [x] Markup por regla (se define el % por grupo, no de a uno)

### Fase 02 · Comercio completo ✅
Todo lo necesario para que un cliente compre de punta a punta.
- [x] Ficha de producto con SEO (para que Google la encuentre)
- [x] Páginas legales de Argentina (arrepentimiento, libro de quejas, términos, privacidad)
- [x] Carrito, cupones de descuento y checkout (retiro o envío)
- [x] Cuentas de cliente: registro, historial de pedidos y favoritos
- [x] Admin de pedidos (con estados) y de cupones
- [x] Productos relacionados y reseñas

### Fase 03 · Pagos online · Mercado Pago ✅
Checkout de Mercado Pago integrado y probado en vivo (pago aprobado con tarjeta de prueba).
- [x] Checkout Pro: crea la preferencia y redirige a pagar
- [x] Webhook que confirma el pago y actualiza el pedido (pagado/rechazado/pendiente)
- [x] Pantalla de retorno + vaciado del carrito solo al confirmarse el pago
- [x] Carrito del home conectado al checkout (Mercado Pago, WhatsApp o transferencia)
- [x] Probado end-to-end en local con credenciales de prueba
- [ ] Deploy a producción + token de PRODUCCIÓN de la cuenta del cliente (ver Fase 04)

### Fase 06 · Envíos ✅
Envío propio por zona, configurable desde el admin.
- [x] Panel `/admin/envios`: retiro, zonas de envío (nombre + costo), envío gratis desde un monto
- [x] El cliente elige retiro o zona en el checkout; el costo se suma al total
- [x] En Mercado Pago el envío va como línea aparte ("Envío $X"), verificado en vivo
- [x] Mercado Envíos construido pero oculto (se prende con `NEXT_PUBLIC_ME_ENABLED` cuando la cuenta de MP lo habilite)

### Fase 08 · Importación y abastecimiento ✅ (versión IA)
Asistente que propone qué conviene importar para revender.
- [x] Panel `/admin/oportunidades`: la IA propone productos por rubro con margen estimado, costo/venta y link de búsqueda en Alibaba
- [x] La IA estima en USD (margen invariante al dólar); probado con generación real
- [ ] Datos REALES de demanda/precio de MercadoLibre: bloqueado por ML (su API no se habilita sin ser vendedor/partner). Se enchufan si se consigue el acceso (Fase 5)

## Pendientes (orden sugerido)

### Fase 04 · Encendido y salida a producción ⬜
El paso que prende todo lo de arriba. Lo hace el dueño con sus credenciales.
- [ ] Correr `supabase.sql` en Supabase (crea pedidos, cupones, favoritos, reseñas, cuentas)
- [ ] Cargar las variables en Vercel: número de WhatsApp, Mercado Pago, datos bancarios (ver `.env.example`)
- [ ] Abrir la tienda al público el 20/12

### Fase 05 · MercadoLibre ⬜
El canal más fuerte de difusión y ventas en Argentina.
- [ ] Publicar los productos de la tienda en MercadoLibre
- [ ] Sincronizar el stock en los dos sentidos (no vender lo que no hay)
- [ ] Requiere conectar la cuenta de MercadoLibre (OAuth)

### Fase 07 · Búsqueda de imágenes en el admin ⬜ (rápida)
Acelera mucho la carga de productos. Es de las más rápidas de hacer.
- [ ] Buscar y traer la foto del producto automáticamente al cargarlo (Google CSE)
- [ ] Elegir entre varias opciones con un clic

### Fase 09 · Facturación electrónica · AFIP ⬜
Factura automática por cada venta.
- [ ] Emisión de factura electrónica (WSFE) en cada pedido
- [ ] Requiere certificado y datos fiscales del negocio

## Continua

### Fase 10 · Difusión y crecimiento ♻️
No es una fase que "termina": es el motor de las ventas.
- Campañas en redes sociales de forma constante
- Buenos precios en MercadoLibre para ganar visibilidad
- El crecimiento depende 100% de que la conozcan

## Notas

- Orden sugerido: primero la Fase 04 (encender lo ya hecho), después MercadoLibre (Fase 05) por su impacto en ventas. La búsqueda de imágenes (Fase 07) es un extra rápido que se puede intercalar cuando se quiera.
- Todo lo marcado como hecho degrada elegante sin credenciales: hasta correr `supabase.sql` y cargar las variables, la tienda no rompe, solo no persiste pedidos ni cobra online.
