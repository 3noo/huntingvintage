-- =============================================================================
-- Hunting Vintage — Production Supabase Schema (Postgres + RLS + Storage + Seed)
-- Brand: Hunting Vintage (@huntingvintagealb) — 1-of-1 Curated Vintage Shop
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  category text not null check (
    category in ('Jackets', 'Jerseys', 'Tops', 'Shirts', 'Bottoms', 'Accessories')
  ),
  size text not null,
  era text not null default '1990s',
  brand text not null default 'Archive Vintage',
  condition text not null default 'Excellent',
  measurements text not null default '',
  price_all integer not null check (price_all >= 0),
  compare_at_price_all integer,
  is_bundle boolean not null default false,
  bundle_badge text,
  bundle_items jsonb,
  images text[] not null default '{}',
  status text not null default 'available' check (
    status in ('available', 'reserved', 'sold')
  ),
  featured boolean not null default false,
  quantity integer not null default 1 check (quantity = 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_compare_at_price_check check (
    compare_at_price_all is null or compare_at_price_all > price_all
  ),
  constraint products_bundle_items_check check (
    bundle_items is null or (
      jsonb_typeof(bundle_items) = 'array' and jsonb_array_length(bundle_items) <= 2
    )
  )
);

-- Idempotent upgrades for existing installations
alter table public.products add column if not exists compare_at_price_all integer;
alter table public.products add column if not exists is_bundle boolean not null default false;
alter table public.products add column if not exists bundle_badge text;
alter table public.products add column if not exists bundle_items jsonb;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  customer_phone text not null,
  city text not null,
  address text not null,
  notes text,
  payment_method text not null default 'cod' check (payment_method = 'cod'),
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'delivered', 'cancelled')
  ),
  subtotal_all integer not null default 0 check (subtotal_all >= 0),
  shipping_all integer not null default 0 check (shipping_all >= 0),
  total_all integer not null check (total_all >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Idempotent upgrades for existing orders tables
alter table public.orders add column if not exists subtotal_all integer not null default 0;
alter table public.orders add column if not exists shipping_all integer not null default 0;
update public.orders
  set subtotal_all = greatest(0, total_all - coalesce(shipping_all, 0))
  where subtotal_all = 0 and total_all > 0;

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_title text not null,
  product_slug text not null,
  product_size text not null,
  product_image text,
  price_all integer not null check (price_all >= 0),
  compare_at_price_all integer,
  is_bundle boolean not null default false,
  bundle_badge text,
  created_at timestamptz not null default now(),
  unique (order_id, product_id)
);

alter table public.order_items add column if not exists compare_at_price_all integer;
alter table public.order_items add column if not exists is_bundle boolean not null default false;
alter table public.order_items add column if not exists bundle_badge text;

-- -----------------------------------------------------------------------------
-- 2. INDEXES
-- -----------------------------------------------------------------------------

create index if not exists idx_products_status on public.products (status);
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_featured on public.products (featured) where featured = true;
create index if not exists idx_products_is_bundle on public.products (is_bundle) where is_bundle = true;
create index if not exists idx_products_on_sale on public.products (compare_at_price_all) where compare_at_price_all is not null;
create index if not exists idx_products_created_at on public.products (created_at desc);

create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_orders_created_at on public.orders (created_at desc);

create index if not exists idx_order_items_order_id on public.order_items (order_id);
create index if not exists idx_order_items_product_id on public.order_items (product_id);

-- -----------------------------------------------------------------------------
-- 3. UPDATED_AT TRIGGER
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. ATOMIC 1-OF-1 COD ORDER CREATION RPC
--    Locks requested product rows FOR UPDATE so concurrent shoppers cannot
--    reserve the same 1-of-1 piece.
-- -----------------------------------------------------------------------------

create or replace function public.create_cod_order(
  p_order_code text,
  p_customer_name text,
  p_customer_phone text,
  p_city text,
  p_address text,
  p_notes text,
  p_product_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_subtotal integer := 0;
  v_shipping integer := 300;
  v_total integer := 0;
  v_normalized_city text := '';
  v_found_count integer := 0;
  v_unavailable text;
  v_prod record;
begin
  if array_length(p_product_ids, 1) is null or array_length(p_product_ids, 1) = 0 then
    raise exception 'EMPTY_CART: At least one product is required';
  end if;

  -- Lock products in deterministic order to avoid deadlocks
  for v_prod in
    select id, title, slug, size, images, price_all, compare_at_price_all, is_bundle, bundle_badge, status
    from public.products
    where id = any(p_product_ids)
    order by id
    for update
  loop
    v_found_count := v_found_count + 1;
    if v_prod.status <> 'available' then
      v_unavailable := coalesce(v_unavailable || ', ', '') || v_prod.title;
    end if;
    v_subtotal := v_subtotal + v_prod.price_all;
  end loop;

  if v_found_count <> (select count(distinct x) from unnest(p_product_ids) as x) then
    raise exception 'PRODUCT_NOT_FOUND: One or more selected pieces no longer exist';
  end if;

  if v_unavailable is not null then
    raise exception 'PRODUCT_UNAVAILABLE: No longer available: %', v_unavailable;
  end if;

  -- City-based COD shipping: Tiranë = 200 Lekë, other Albanian cities (rrethe) = 300 Lekë
  v_normalized_city := regexp_replace(
    translate(lower(trim(coalesce(p_city, ''))), 'ëéèêäáàâ', 'eeeeaaaa'),
    '\s+',
    ' ',
    'g'
  );
  if v_normalized_city in ('tirane', 'tirana') then
    v_shipping := 200;
  else
    v_shipping := 300;
  end if;
  v_total := v_subtotal + v_shipping;

  insert into public.orders (
    order_code,
    customer_name,
    customer_phone,
    city,
    address,
    notes,
    payment_method,
    status,
    subtotal_all,
    shipping_all,
    total_all
  ) values (
    p_order_code,
    p_customer_name,
    p_customer_phone,
    p_city,
    p_address,
    nullif(trim(coalesce(p_notes, '')), ''),
    'cod',
    'pending',
    v_subtotal,
    v_shipping,
    v_total
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id,
    product_id,
    product_title,
    product_slug,
    product_size,
    product_image,
    price_all,
    compare_at_price_all,
    is_bundle,
    bundle_badge
  )
  select
    v_order_id,
    p.id,
    p.title,
    p.slug,
    p.size,
    case when array_length(p.images, 1) >= 1 then p.images[1] else null end,
    p.price_all,
    p.compare_at_price_all,
    p.is_bundle,
    p.bundle_badge
  from public.products p
  where p.id = any(p_product_ids);

  update public.products
  set status = 'reserved'
  where id = any(p_product_ids);

  return v_order_id;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
--    Shoppers do not have accounts: public reads products only; customer PII
--    in orders/order_items is restricted to authenticated admin (or service_role).
-- -----------------------------------------------------------------------------

alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Products policies
drop policy if exists "Public can view all products" on public.products;
create policy "Public can view all products"
  on public.products for select
  using (true);

drop policy if exists "Admin can insert products" on public.products;
create policy "Admin can insert products"
  on public.products for insert
  to authenticated
  with check (true);

drop policy if exists "Admin can update products" on public.products;
create policy "Admin can update products"
  on public.products for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin can delete products" on public.products;
create policy "Admin can delete products"
  on public.products for delete
  to authenticated
  using (true);

-- Orders policies (admin only — public checkout runs via server API / service role)
drop policy if exists "Admin can manage orders" on public.orders;
create policy "Admin can manage orders"
  on public.orders for all
  to authenticated
  using (true)
  with check (true);

-- Order items policies (admin only)
drop policy if exists "Admin can manage order items" on public.order_items;
create policy "Admin can manage order items"
  on public.order_items for all
  to authenticated
  using (true)
  with check (true);

-- -----------------------------------------------------------------------------
-- 6. STORAGE BUCKET ('product-images')
-- -----------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read product images" on storage.objects;
create policy "Public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Admin upload product images" on storage.objects;
create policy "Admin upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');

drop policy if exists "Admin update product images" on storage.objects;
create policy "Admin update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images')
  with check (bucket_id = 'product-images');

drop policy if exists "Admin delete product images" on storage.objects;
create policy "Admin delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images');

-- -----------------------------------------------------------------------------
-- 7. SEED DATA (11 Curated 1-of-1 Pieces including 3 Sale Items + 1 Duo Drop)
-- -----------------------------------------------------------------------------

insert into public.products (
  id, title, slug, description, category, size, era, brand, condition,
  measurements, price_all, compare_at_price_all, is_bundle, bundle_badge, bundle_items,
  images, status, featured
) values
(
  '11111111-1111-4111-8111-111111111111',
  '90s Terrace & Y2K Duo Drop (1 + 1 Free)',
  '90s-terrace-y2k-duo-drop-1-plus-1-free',
  'Exclusive 2-piece Hunting Vintage duo drop — buy the 90s Brazil #10 Raglan Football Shirt and get the Seventh Symphony Y2K Studded Graphic Tee completely free. Curated together as a single 1-of-1 Tirana archive bundle, delivered Cash on Delivery.',
  'Jerseys', 'L', '1990s / 2000s', 'Hunting Vintage Duo', 'Very Good',
  'Piece 1 (L): Pit 56 cm · Length 73 cm | Piece 2 (M): Pit 51 cm · Length 69 cm',
  4200, 7400, true, '1 + 1 Free',
  '[{"title":"90s Brazil #10 Raglan Football Shirt","size":"L","note":"Main piece · Sun-washed canary yellow & forest green"},{"title":"Seventh Symphony Y2K Studded Graphic Tee","size":"M","note":"FREE bonus piece included in this duo drop"}]'::jsonb,
  array['/images/Hero5.jpeg', '/images/WhatsApp Image 2024-06-09 at 7.54.48 PM.jpeg'], 'available', true
),
(
  '11111111-1111-4111-8111-111111111101',
  'COPA CCCP Retro Polo Football Jersey',
  'copa-cccp-retro-polo-football-jersey',
  'Authentic COPA archival cotton-blend retro polo jersey featuring crisp bold lettering across the chest and a structured vintage collar. Heavyweight drape with classic 90s terrace attitude — strictly 1 of 1 in our Tirana archive.',
  'Jerseys', 'XL', '1990s', 'COPA', 'Excellent',
  'Pit to pit: 59 cm · Length: 75 cm',
  4800, 6000, false, null, null,
  array['/images/highlight-1.jpeg'], 'available', true
),
(
  '11111111-1111-4111-8111-111111111102',
  '90s Brazil #10 Raglan Football Shirt',
  '90s-brazil-10-raglan-football-shirt',
  'Classic 1990s Brazil #10 raglan football shirt in sun-washed canary yellow and forest green sleeves. Breathable retro knit with iconic back number detailing. Hand-picked 1-of-1 piece.',
  'Jerseys', 'L', '1990s', 'Archive Vintage', 'Very Good',
  'Pit to pit: 56 cm · Length: 73 cm',
  4200, null, false, null, null,
  array['/images/Hero5.jpeg', '/images/Hero-5.jpeg'], 'available', true
),
(
  '11111111-1111-4111-8111-111111111103',
  'Wu-Tang Clan Embroidered Mesh Jersey',
  'wu-tang-clan-embroidered-mesh-jersey',
  'Rare early-2000s Wu-Wear heavyweight mesh jersey with full-chest stitched embroidery and contrast trim. Oversized archival silhouette in crisp condition — only one piece available.',
  'Jerseys', 'XL', '2000s', 'Wu-Wear', 'Excellent',
  'Pit to pit: 62 cm · Length: 78 cm',
  5500, 7200, false, null, null,
  array['/images/highlight-22.jpeg'], 'available', true
),
(
  '11111111-1111-4111-8111-111111111104',
  '90s Patchwork Black Leather Bomber',
  '90s-patchwork-black-leather-bomber',
  'Supple 1990s European archive patchwork leather bomber jacket with natural grain patina, ribbed cuffs, and warm satin lining. A statement outerwear piece curated exclusively for Hunting Vintage.',
  'Jackets', 'L', '1990s', 'European Archive', 'Excellent',
  'Pit to pit: 60 cm · Length: 67 cm · Sleeve: 63 cm',
  8900, 12000, false, null, null,
  array['/images/Hero.jpeg'], 'available', true
),
(
  '11111111-1111-4111-8111-111111111105',
  'Seventh Symphony Y2K Studded Graphic Tee',
  'seventh-symphony-y2k-studded-graphic-tee',
  'True Y2K-era graphic tee by The Seventh Symphony featuring tonal stud accents and softly faded washed cotton. Effortless boxy fit with genuine vintage character.',
  'Tops', 'M', '2000s', 'The Seventh Symphony', 'Very Good',
  'Pit to pit: 51 cm · Length: 69 cm',
  3200, null, false, null, null,
  array['/images/WhatsApp Image 2024-06-09 at 7.54.48 PM.jpeg'], 'available', false
),
(
  '11111111-1111-4111-8111-111111111106',
  'Liverpool FC 12/13 Warrior Home Polo',
  'liverpool-fc-12-13-warrior-home-polo',
  'Iconic 2012/13 Liverpool FC Warrior Sports home polo jersey in deep crimson red with embroidered golden crest and classic fold-over collar. Clean collector''s grade condition.',
  'Jerseys', 'M', '2010s', 'Warrior Sports', 'Excellent',
  'Pit to pit: 52 cm · Length: 71 cm',
  3900, null, false, null, null,
  array['/images/WhatsApp Image 2024-06-09 at 7.55.08 PM.jpeg'], 'available', false
),
(
  '11111111-1111-4111-8111-111111111107',
  'Kappa Jamaica Sleeveless Retro Jersey',
  'kappa-jamaica-sleeveless-retro-jersey',
  'Early-2000s Kappa Jamaica sleeveless jersey with signature taped shoulder branding and vibrant gold-and-emerald trim. Lightweight archival sportswear built for summer layering.',
  'Jerseys', 'L', '2000s', 'Kappa', 'Very Good',
  'Pit to pit: 55 cm · Length: 74 cm',
  3600, null, false, null, null,
  array['/images/WhatsApp Image 2024-06-09 at 7.56.29 PM.jpeg'], 'available', false
),
(
  '11111111-1111-4111-8111-111111111108',
  'Engelbert Strauss Olive Workwear Shorts',
  'engelbert-strauss-olive-workwear-shorts',
  'Heavy-duty German workwear utility shorts by Engelbert Strauss in muted archival olive with multi-pocket construction and reinforced stitching. Clean broken-in feel.',
  'Bottoms', 'M', '2000s', 'Engelbert Strauss', 'Excellent',
  'Waist: 82 cm (32 in) · Outseam: 53 cm',
  4100, null, false, null, null,
  array['/images/Hero6.jpeg'], 'available', false
),
(
  '11111111-1111-4111-8111-111111111109',
  'Rolling Stones Psychedelic Tongue Tee',
  'rolling-stones-psychedelic-tongue-tee',
  '2000s vintage music tee featuring a psychedelic print of the iconic Rolling Stones tongue emblem on soft washed charcoal cotton. Currently reserved awaiting WhatsApp order confirmation.',
  'Tops', 'L', '2000s', 'Vintage Merch', 'Very Good',
  'Pit to pit: 55 cm · Length: 72 cm',
  3500, null, false, null, null,
  array['/images/highlight-2.jpeg'], 'reserved', false
),
(
  '11111111-1111-4111-8111-111111111110',
  '90s Racing-Stripe Short-Sleeve Bowling Shirt',
  '90s-racing-stripe-short-sleeve-bowling-shirt',
  'Relaxed-drape 1990s Armando Archive camp-collar bowling shirt with vertical racing stripes and vintage buttons. Sold to a collector in Tirana.',
  'Shirts', 'L', '1990s', 'Armando Archive', 'Excellent',
  'Pit to pit: 58 cm · Length: 74 cm',
  3800, null, false, null, null,
  array['/images/highlight-3.jpeg'], 'sold', false
)
on conflict (slug) do nothing;
