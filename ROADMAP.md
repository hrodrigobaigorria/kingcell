# Kingcell — Hoja de ruta por fases

Plan de construcción de la tienda, por fases. Cada fase es un bloque cerrado que se despliega y se prueba antes de pasar al siguiente. Lo vamos tildando a medida que avanzamos.

**Avance:** 7 fases hechas · 3 pendientes · 1 continua.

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

### Fase 07 · Búsqueda de imágenes + carga desde foto ✅
Acelera mucho la carga de productos.
- [x] Buscar y traer la foto del producto automáticamente (DuckDuckGo, sin API key; la elegida se re-hostea a Supabase). Google CSE quedó descartado (deprecado).
- [x] Elegir entre varias opciones con un clic (botón «Buscar imagen» en el form + filtro «Sin imagen» en la lista)
- [x] **Carga masiva desde FOTO de la lista del proveedor**: el admin sube una foto de la lista de precios → la IA de visión la lee (la imagen se parte en bandas ampliadas en el cliente para más precisión, ~90%) → cae en una tabla EDITABLE (nombre, cantidad, costo) para revisar/corregir antes de importar → entra por el mismo upsert (lo existente actualiza precio, lo nuevo se crea). `src/lib/admin/import-image.ts` + `/api/admin/import/image` + `ImportWizard`. Necesita `OPENAI_API_KEY`.
  - Nota: la lectura de dígitos nunca es 100% (por eso el paso editable es obligatorio: revisar los costos contra la foto).
- [x] **Galería de fotos por producto (mínimo 3: 1 principal + secundarias)**. El buscador de imágenes ahora es multi-selección (la 1ª = principal, el resto secundarias, re-hostea todas); el form del admin muestra las secundarias (miniaturas + quitar) y hay un filtro «Fotos < 3» para completar las que faltan; la ficha de producto muestra una galería con miniaturas. Columna nueva `products.images` (jsonb, secundarias). **Requiere correr el `alter table ... add column images` de `supabase.sql`** (sin él, degrada: guarda solo la principal).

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

- Orden sugerido: primero la Fase 04 (encender lo ya hecho), después MercadoLibre (Fase 05) por su impacto en ventas.
- Todo lo marcado como hecho degrada elegante sin credenciales: hasta correr `supabase.sql` y cargar las variables, la tienda no rompe, solo no persiste pedidos ni cobra online.
