create extension if not exists pgcrypto;

create type public.app_role as enum ('standard_user', 'admin', 'super_admin');
create type public.gateway_name as enum ('stripe', 'paypal', 'square', 'other');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  role public.app_role not null default 'standard_user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.permissions_matrix (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  permission text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (profile_id, permission)
);

create table if not exists public.practitioners (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  specialty text not null,
  languages text[] not null default '{}',
  bio text,
  calendly_user_uri text,
  calendly_event_type_uri text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null,
  category text not null,
  tcm_properties text[] not null default '{}',
  price_cents integer not null check (price_cents >= 0),
  sku text not null unique,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  calendly_event_uri text unique,
  calendly_invitee_uri text unique,
  practitioner_id uuid references public.practitioners(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  invitee_email text not null,
  start_time timestamptz not null,
  end_time timestamptz not null,
  timezone text,
  status text not null default 'scheduled',
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.payment_configs (
  id uuid primary key default gen_random_uuid(),
  gateway public.gateway_name not null,
  merchant_id text not null,
  tax_rate numeric(5,2) not null default 0,
  mode text not null default 'test',
  is_active boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  gateway public.gateway_name not null,
  external_payment_id text not null unique,
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'usd',
  status text not null,
  paid_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  session_id text not null,
  user_message text not null,
  response_message text not null,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'standard_user'::public.app_role
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name);

  return new;
end;
$$;

create or replace function public.current_role()
returns public.app_role
language sql
stable
as $$
  select coalesce(
    (auth.jwt() -> 'user_metadata' ->> 'role')::public.app_role,
    (select role from public.profiles where id = auth.uid()),
    'standard_user'::public.app_role
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select public.current_role() in ('admin'::public.app_role, 'super_admin'::public.app_role);
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
as $$
  select public.current_role() = 'super_admin'::public.app_role;
$$;

alter table public.profiles enable row level security;
alter table public.permissions_matrix enable row level security;
alter table public.practitioners enable row level security;
alter table public.products enable row level security;
alter table public.appointments enable row level security;
alter table public.payment_configs enable row level security;
alter table public.transactions enable row level security;
alter table public.ai_conversations enable row level security;

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
on public.profiles for select
using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_self_or_admin" on public.profiles;
create policy "profiles_update_self_or_admin"
on public.profiles for update
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_insert_self_or_admin" on public.profiles;
create policy "profiles_insert_self_or_admin"
on public.profiles for insert
with check (id = auth.uid() or public.is_admin());

drop policy if exists "permissions_super_admin_only" on public.permissions_matrix;
create policy "permissions_super_admin_only"
on public.permissions_matrix
for all
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "practitioners_public_read" on public.practitioners;
create policy "practitioners_public_read"
on public.practitioners for select
using (true);

drop policy if exists "practitioners_admin_write" on public.practitioners;
create policy "practitioners_admin_write"
on public.practitioners for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
on public.products for select
using (true);

drop policy if exists "products_admin_write" on public.products;
create policy "products_admin_write"
on public.products for all
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "appointments_select_own_or_admin" on public.appointments;
create policy "appointments_select_own_or_admin"
on public.appointments for select
using (public.is_admin() or user_id = auth.uid());

drop policy if exists "appointments_insert_own_or_admin" on public.appointments;
create policy "appointments_insert_own_or_admin"
on public.appointments for insert
with check (public.is_admin() or user_id = auth.uid());

drop policy if exists "appointments_update_admin_only" on public.appointments;
create policy "appointments_update_admin_only"
on public.appointments for update
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "payment_configs_super_admin_only" on public.payment_configs;
create policy "payment_configs_super_admin_only"
on public.payment_configs for all
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "transactions_admin_read" on public.transactions;
create policy "transactions_admin_read"
on public.transactions for select
using (public.is_admin());

drop policy if exists "transactions_super_admin_write" on public.transactions;
create policy "transactions_super_admin_write"
on public.transactions for all
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "ai_conversations_owner_admin" on public.ai_conversations;
create policy "ai_conversations_owner_admin"
on public.ai_conversations for select
using (public.is_admin() or user_id = auth.uid());

drop policy if exists "ai_conversations_insert_self" on public.ai_conversations;
create policy "ai_conversations_insert_self"
on public.ai_conversations for insert
with check (public.is_admin() or user_id = auth.uid());

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists trg_practitioners_updated_at on public.practitioners;
create trigger trg_practitioners_updated_at
before update on public.practitioners
for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists trg_appointments_updated_at on public.appointments;
create trigger trg_appointments_updated_at
before update on public.appointments
for each row execute function public.set_updated_at();

drop trigger if exists trg_payment_configs_updated_at on public.payment_configs;
create trigger trg_payment_configs_updated_at
before update on public.payment_configs
for each row execute function public.set_updated_at();

drop trigger if exists trg_auth_user_profile on auth.users;
create trigger trg_auth_user_profile
after insert on auth.users
for each row execute function public.handle_new_user_profile();
