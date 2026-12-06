-- ============================================================
-- Kingcell — schema del e-commerce
-- Correr en el SQL Editor de la Supabase DEDICADA a Kingcell.
-- Idempotente: se puede volver a correr sin romper nada.
-- ============================================================

-- ---------- Tabla de productos ----------
create table if not exists public.products (
  id            bigint generated always as identity primary key,
  slug          text unique not null,
  name          text not null,
  brand         text not null default '',
  category      text not null,
  price         numeric not null default 0,
  old_price     numeric not null default 0,
  image         text not null default '',
  images        jsonb not null default '[]',  -- fotos SECUNDARIAS (la principal es image); galeria = [image, ...images]
  tag           text,                      -- 'top' | 'deal' | null
  free_shipping boolean not null default true,
  cuotas        int not null default 12,
  rating        numeric not null default 4.5,
  reviews       int not null default 0,
  stock         int not null default 0,
  active        boolean not null default true,
  sku           text not null default '',   -- codigo del proveedor (para actualizar precios al re-importar)
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Para tablas ya creadas: agrega la columna sku si falta.
alter table public.products add column if not exists sku text not null default '';
-- Fotos secundarias (galeria de >=3 fotos por producto).
alter table public.products add column if not exists images jsonb not null default '[]';

create index if not exists products_category_idx on public.products (category);
create index if not exists products_active_idx on public.products (active);
create index if not exists products_sku_idx on public.products (sku) where sku <> '';

-- updated_at automatico en cada UPDATE
create or replace function public.touch_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- ---------- RLS ----------
-- Lectura publica SOLO de productos activos (la tienda usa la anon key).
-- La escritura (panel admin) va con la service-role key, que bypassea RLS.
alter table public.products enable row level security;

drop policy if exists "productos activos visibles" on public.products;
create policy "productos activos visibles" on public.products
  for select using (active = true);

-- ---------- Storage: bucket publico para fotos de productos ----------
insert into storage.buckets (id, name, public)
  values ('product-images', 'product-images', true)
  on conflict (id) do nothing;

-- ---------- Seed: 28 productos (no duplica si ya existen) ----------
insert into public.products
  (slug, name, brand, category, price, old_price, image, tag, free_shipping, cuotas, rating, reviews, stock, active)
values
('iphone-15-pro-256gb-titanio-natural', 'iPhone 15 Pro 256GB Titanio Natural', 'Apple', 'celulares', 1799999, 2299999, '/img/1.jpg', 'top', true, 12, 4.7, 663, 10, true),
('samsung-galaxy-s24-ultra-512gb', 'Samsung Galaxy S24 Ultra 512GB', 'Samsung', 'celulares', 1599999, 1999999, '/img/2.jpg', 'top', true, 12, 4.4, 1276, 10, true),
('xiaomi-redmi-note-13-pro-256gb', 'Xiaomi Redmi Note 13 Pro 256GB', 'Xiaomi', 'celulares', 489999, 629999, '/img/3.jpg', 'deal', true, 12, 4.8, 1889, 10, true),
('motorola-edge-50-fusion-256gb', 'Motorola Edge 50 Fusion 256GB', 'Motorola', 'celulares', 529999, 699999, '/img/4.jpg', null, true, 12, 4.6, 2502, 10, true),
('iphone-14-128gb-medianoche', 'iPhone 14 128GB Medianoche', 'Apple', 'celulares', 1149999, 1399999, '/img/5.jpg', null, true, 12, 4.3, 565, 10, true),
('samsung-galaxy-a55-5g-256gb', 'Samsung Galaxy A55 5G 256GB', 'Samsung', 'celulares', 549999, 699999, '/img/6.jpg', 'deal', true, 12, 4.7, 1178, 10, true),
('auriculares-inalambricos-airpods-pro-2', 'Auriculares inalámbricos AirPods Pro 2', 'Apple', 'audio', 389999, 489999, '/img/7.jpg', 'top', true, 12, 4.5, 1791, 10, true),
('auriculares-samsung-galaxy-buds2-pro', 'Auriculares Samsung Galaxy Buds2 Pro', 'Samsung', 'audio', 199999, 279999, '/img/8.jpg', 'deal', true, 12, 4.9, 2404, 10, true),
('auriculares-bluetooth-jbl-tune-520bt', 'Auriculares Bluetooth JBL Tune 520BT', 'JBL', 'audio', 64999, 89999, '/img/9.jpg', null, true, 12, 4.6, 467, 10, true),
('parlante-portatil-jbl-flip-6-bluetooth', 'Parlante portátil JBL Flip 6 Bluetooth', 'JBL', 'parlantes', 139999, 179999, '/img/10.jpg', 'deal', true, 12, 4.4, 1080, 10, true),
('parlante-bose-soundlink-flex', 'Parlante Bose SoundLink Flex', 'Bose', 'parlantes', 229999, 289999, '/img/11.jpg', null, true, 12, 4.8, 1693, 10, true),
('smartwatch-apple-watch-series-9-45mm', 'Smartwatch Apple Watch Series 9 45mm', 'Apple', 'smartwatch', 649999, 799999, '/img/12.jpg', 'top', true, 12, 4.5, 2306, 10, true),
('smartwatch-samsung-galaxy-watch6-44mm', 'Smartwatch Samsung Galaxy Watch6 44mm', 'Samsung', 'smartwatch', 349999, 449999, '/img/13.jpg', 'deal', true, 12, 4.3, 369, 10, true),
('smartwatch-xiaomi-watch-2-pro', 'Smartwatch Xiaomi Watch 2 Pro', 'Xiaomi', 'smartwatch', 189999, 239999, '/img/14.jpg', null, true, 12, 4.7, 982, 10, true),
('tablet-samsung-galaxy-tab-s9-fe-128gb', 'Tablet Samsung Galaxy Tab S9 FE 128GB', 'Samsung', 'tablets', 699999, 849999, '/img/15.jpg', null, true, 12, 4.5, 1595, 10, true),
('ipad-10ma-generacion-64gb-wifi', 'iPad 10ma Generación 64GB WiFi', 'Apple', 'tablets', 799999, 949999, '/img/16.jpg', 'top', true, 12, 4.8, 2208, 10, true),
('tablet-lenovo-tab-m11-128gb', 'Tablet Lenovo Tab M11 128GB', 'Lenovo', 'tablets', 329999, 429999, '/img/17.jpg', 'deal', true, 12, 4.6, 271, 10, true),
('notebook-lenovo-ideapad-3-i5-16gb-512gb', 'Notebook Lenovo IdeaPad 3 i5 16GB 512GB', 'Lenovo', 'electronica', 999999, 1299999, '/img/18.jpg', 'deal', true, 12, 4.4, 884, 10, true),
('monitor-gamer-samsung-odyssey-27-165hz', 'Monitor Gamer Samsung Odyssey 27" 165Hz', 'Samsung', 'electronica', 459999, 589999, '/img/19.jpg', null, true, 12, 4.7, 1497, 10, true),
('cargador-apple-usb-c-20w-original', 'Cargador Apple USB-C 20W original', 'Apple', 'cargadores', 34999, 49999, '/img/20.jpg', null, true, 6, 4.5, 2110, 10, true),
('cargador-samsung-super-fast-45w', 'Cargador Samsung Super Fast 45W', 'Samsung', 'cargadores', 29999, 44999, '/img/21.jpg', 'deal', true, 6, 4.9, 173, 10, true),
('power-bank-anker-20000mah-22-5w', 'Power Bank Anker 20000mAh 22.5W', 'Anker', 'cargadores', 69999, 99999, '/img/22.jpg', 'deal', true, 12, 4.6, 786, 10, true),
('cable-usb-c-a-usb-c-2m-carga-rapida', 'Cable USB-C a USB-C 2m carga rápida', 'Baseus', 'accesorios', 12999, 19999, '/img/23.jpg', null, false, 3, 4.4, 1399, 10, true),
('funda-silicona-iphone-15-con-magsafe', 'Funda silicona iPhone 15 con MagSafe', 'Spigen', 'accesorios', 18999, 29999, '/img/24.jpg', null, true, 3, 4.8, 2012, 10, true),
('vidrio-templado-9h-iphone-pack-x2', 'Vidrio templado 9H iPhone (pack x2)', 'Genérico', 'accesorios', 7999, 13999, '/img/25.jpg', 'deal', false, 3, 4.5, 75, 10, true),
('funda-antishock-samsung-galaxy-s24', 'Funda antishock Samsung Galaxy S24', 'Spigen', 'accesorios', 21999, 32999, '/img/26.jpg', null, true, 3, 4.3, 688, 10, true),
('soporte-auto-magnetico-para-celular', 'Soporte auto magnético para celular', 'Baseus', 'accesorios', 15999, 24999, '/img/27.jpg', null, false, 3, 4.7, 1301, 10, true),
('auriculares-in-ear-gamer-con-microfono', 'Auriculares in-ear gamer con micrófono', 'Redragon', 'audio', 24999, 39999, '/img/28.jpg', 'deal', true, 6, 4.5, 1914, 10, true)
on conflict (slug) do nothing;

-- ============================================================
-- FASE FUNCIONAL: pedidos, cuentas, cupones, legales, canales
-- Idempotente. Correr todo este archivo cuando cambie el schema.
-- ============================================================

-- ---------- Solicitudes (arrepentimiento, libro de quejas, contacto) ----------
create table if not exists public.store_requests (
  id          bigint generated always as identity primary key,
  type        text not null,              -- 'arrepentimiento' | 'queja' | 'contacto'
  name        text not null default '',
  contact     text not null default '',   -- email o telefono
  order_ref   text not null default '',
  message     text not null default '',
  status      text not null default 'nuevo',
  created_at  timestamptz not null default now()
);
create index if not exists store_requests_type_idx on public.store_requests (type, created_at desc);
alter table public.store_requests enable row level security; -- solo service-role

-- ---------- Perfiles de cliente (extiende auth.users) ----------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '',
  phone       text not null default '',
  created_at  timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "perfil propio select" on public.profiles;
create policy "perfil propio select" on public.profiles for select using (auth.uid() = id);
drop policy if exists "perfil propio upsert" on public.profiles;
create policy "perfil propio upsert" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "perfil propio update" on public.profiles;
create policy "perfil propio update" on public.profiles for update using (auth.uid() = id);

-- ---------- Direcciones de envio ----------
create table if not exists public.addresses (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null default '',
  phone       text not null default '',
  street      text not null default '',
  city        text not null default '',
  province    text not null default '',
  zip         text not null default '',
  notes       text not null default '',
  created_at  timestamptz not null default now()
);
create index if not exists addresses_user_idx on public.addresses (user_id);
alter table public.addresses enable row level security;
drop policy if exists "direcciones propias" on public.addresses;
create policy "direcciones propias" on public.addresses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Pedidos ----------
create table if not exists public.orders (
  id               bigint generated always as identity primary key,
  user_id          uuid references auth.users(id) on delete set null, -- null = invitado
  status           text not null default 'pendiente',    -- pendiente|pagado|enviado|entregado|cancelado
  payment_method   text not null default '',             -- mercadopago|whatsapp|transferencia
  payment_status   text not null default 'pendiente',    -- pendiente|aprobado|rechazado
  mp_payment_id    text not null default '',
  subtotal         numeric not null default 0,
  discount         numeric not null default 0,
  shipping_cost    numeric not null default 0,
  total            numeric not null default 0,
  coupon_code      text not null default '',
  customer_name    text not null default '',
  customer_email   text not null default '',
  customer_phone   text not null default '',
  shipping         jsonb not null default '{}'::jsonb,    -- direccion + metodo de envio
  created_at       timestamptz not null default now()
);
create index if not exists orders_user_idx on public.orders (user_id, created_at desc);
create index if not exists orders_status_idx on public.orders (status, created_at desc);
alter table public.orders enable row level security;
drop policy if exists "pedidos propios" on public.orders;
create policy "pedidos propios" on public.orders for select using (auth.uid() = user_id);

create table if not exists public.order_items (
  id          bigint generated always as identity primary key,
  order_id    bigint not null references public.orders(id) on delete cascade,
  product_id  bigint,
  name        text not null default '',
  price       numeric not null default 0,
  qty         int not null default 1
);
create index if not exists order_items_order_idx on public.order_items (order_id);
alter table public.order_items enable row level security; -- se lee server-side (service-role)

-- ---------- Cupones / promociones ----------
create table if not exists public.coupons (
  id          bigint generated always as identity primary key,
  code        text unique not null,
  kind        text not null default 'percent',  -- percent | fixed
  value       numeric not null default 0,
  min_amount  numeric not null default 0,
  category    text not null default '',          -- opcional: aplica solo a esa categoria
  active      boolean not null default true,
  max_uses    int not null default 0,            -- 0 = ilimitado
  uses        int not null default 0,
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.coupons enable row level security; -- validacion/gestion server-side

-- ---------- Favoritos ----------
create table if not exists public.favorites (
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  bigint not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);
alter table public.favorites enable row level security;
drop policy if exists "favoritos propios" on public.favorites;
create policy "favoritos propios" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- Reseñas de productos ----------
create table if not exists public.product_reviews (
  id          bigint generated always as identity primary key,
  product_id  bigint not null,
  user_id     uuid references auth.users(id) on delete set null,
  author      text not null default '',
  rating      int not null default 5,
  comment     text not null default '',
  approved    boolean not null default true,
  created_at  timestamptz not null default now()
);
create index if not exists reviews_product_idx on public.product_reviews (product_id, created_at desc);
alter table public.product_reviews enable row level security;
drop policy if exists "reseñas aprobadas visibles" on public.product_reviews;
create policy "reseñas aprobadas visibles" on public.product_reviews for select using (approved = true);
drop policy if exists "reseña propia" on public.product_reviews;
create policy "reseña propia" on public.product_reviews for insert with check (auth.uid() = user_id);

-- ---------- MercadoLibre: vínculo producto <-> publicación ----------
create table if not exists public.ml_links (
  product_id   bigint primary key,
  ml_item_id   text not null default '',
  permalink    text not null default '',
  last_sync    timestamptz,
  status       text not null default ''
);
alter table public.ml_links enable row level security; -- service-role

-- ---------- Oportunidades de importación (agente ML + Alibaba) ----------
create table if not exists public.import_opportunities (
  id             bigint generated always as identity primary key,
  title          text not null default '',
  category       text not null default '',
  ml_demand      text not null default '',   -- señal de demanda en ML
  ml_price       numeric not null default 0, -- precio de venta de referencia en ML
  supplier_price numeric not null default 0, -- costo estimado en Alibaba
  margin_pct     numeric not null default 0,
  source_url     text not null default '',
  note           text not null default '',
  created_at     timestamptz not null default now()
);
create index if not exists import_opps_idx on public.import_opportunities (created_at desc);
alter table public.import_opportunities enable row level security; -- service-role

-- ---------- Configuración de la tienda (envíos, etc.) ----------
create table if not exists public.store_settings (
  key         text primary key,          -- 'shipping', etc.
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
alter table public.store_settings enable row level security; -- se lee/escribe server-side (service-role)
