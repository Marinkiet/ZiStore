-- Run this in Supabase: SQL Editor > New query > Run

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (category in ('sneakers','tshirts','socks','others')),
  price numeric(10,2) not null check (price >= 0),
  description text default '',
  image_url text,
  sizes text[] default '{}',
  in_stock boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  method text not null check (method in ('delivery','pickup')),
  location text not null,
  notes text,
  items jsonb not null,
  total numeric(10,2) not null,
  created_at timestamptz not null default now()
);

alter table products enable row level security;
alter table orders enable row level security;

-- Everyone can browse products; only the logged-in seller can change them.
create policy "public read products" on products for select using (true);
create policy "seller insert products" on products for insert to authenticated with check (true);
create policy "seller update products" on products for update to authenticated using (true);
create policy "seller delete products" on products for delete to authenticated using (true);

-- Orders are written by the server (service role bypasses RLS). Only the seller can read them.
create policy "seller read orders" on orders for select to authenticated using (true);
create policy "seller delete orders" on orders for delete to authenticated using (true);

-- Image storage
insert into storage.buckets (id, name, public) values ('products', 'products', true)
  on conflict (id) do nothing;
create policy "public read images" on storage.objects for select using (bucket_id = 'products');
create policy "seller upload images" on storage.objects for insert to authenticated with check (bucket_id = 'products');
create policy "seller delete images" on storage.objects for delete to authenticated using (bucket_id = 'products');

-- Store settings (store name). Safe to run again on an existing project.
create table if not exists settings (
  key text primary key,
  value text not null
);
alter table settings enable row level security;
drop policy if exists "public read settings" on settings;
drop policy if exists "seller insert settings" on settings;
drop policy if exists "seller update settings" on settings;
create policy "public read settings" on settings for select using (true);
create policy "seller insert settings" on settings for insert to authenticated with check (true);
create policy "seller update settings" on settings for update to authenticated using (true);
insert into settings (key, value) values ('store_name', 'ZiStore') on conflict (key) do nothing;
