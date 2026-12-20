-- Idempotent migration: City-based COD shipping (Tiranë +200 Lekë, other cities +300 Lekë)

alter table public.orders add column if not exists subtotal_all integer not null default 0;
alter table public.orders add column if not exists shipping_all integer not null default 0;

update public.orders
  set subtotal_all = greatest(0, total_all - coalesce(shipping_all, 0))
  where subtotal_all = 0 and total_all > 0;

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

notify pgrst, 'reload schema';
