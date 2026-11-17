-- =====================================================================
-- SAHAKARYA — database schema (Supabase / Postgres)
-- HOW TO USE: Supabase dashboard → SQL Editor → New query →
--             paste this whole file → Run. Run it ONCE on a fresh project.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- 1. MEMBERS
-- A profile is either linked to a login (user_id) or is an "assisted"
-- member added by a volunteer (user_id null) for people without phones.
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid unique references auth.users(id) on delete set null,
  full_name     text not null check (char_length(full_name) between 1 and 100),
  member_type   text not null default 'student'
                check (member_type in ('student','resident','staff','artisan','shg')),
  locality      text,
  college_id_no text,
  bio           text,
  role          text not null default 'member' check (role in ('member','volunteer','admin')),
  verified      boolean not null default false,
  added_by      uuid references public.profiles(id) on delete set null,
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now()
);

-- Phone numbers live separately so they are only visible to the person,
-- to volunteers/admins, and to the other party of an accepted exchange.
create table public.profile_contacts (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  phone      text check (phone ~ '^[0-9]{10}$')
);

-- ---------------------------------------------------------------------
-- Helper functions (security definer avoids RLS recursion)
-- ---------------------------------------------------------------------
create or replace function public.my_profile_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.profiles where user_id = auth.uid()
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where user_id = auth.uid() and role in ('volunteer','admin'))
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where user_id = auth.uid() and role = 'admin')
$$;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  pid uuid;
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (user_id, full_name, member_type, locality, college_id_no)
  values (
    new.id,
    coalesce(nullif(trim(m->>'full_name'), ''), split_part(new.email, '@', 1)),
    case when m->>'member_type' in ('student','resident','staff','artisan','shg')
         then m->>'member_type' else 'student' end,
    nullif(trim(m->>'locality'), ''),
    nullif(trim(m->>'college_id_no'), '')
  )
  returning id into pid;

  if coalesce(m->>'phone', '') ~ '^[0-9]{10}$' then
    insert into public.profile_contacts (profile_id, phone) values (pid, m->>'phone');
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Members cannot promote or verify themselves.
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return new; end if;          -- SQL editor / service role
  if new.user_id is distinct from old.user_id then
    raise exception 'Login link cannot be changed';
  end if;
  if new.role is distinct from old.role and not public.is_admin() then
    raise exception 'Only an admin can change roles';
  end if;
  if new.verified is distinct from old.verified and not public.is_staff() then
    raise exception 'Only volunteers or admins can verify members';
  end if;
  return new;
end $$;

create trigger protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------------------------------------------------------------------
-- 2. WASTE-TO-WEALTH: material collected for remaking
-- ---------------------------------------------------------------------
create table public.material_batches (
  id            uuid primary key default gen_random_uuid(),
  donor_id      uuid references public.profiles(id) on delete set null,
  material_type text not null check (material_type in ('paper','cloth','plastic','ewaste','other')),
  description   text,
  weight_kg     numeric(8,2) not null default 0 check (weight_kg >= 0),
  maker_id      uuid references public.profiles(id) on delete set null,
  status        text not null default 'collected' check (status in ('collected','with_maker','converted')),
  photo_url     text,
  logged_by     uuid references public.profiles(id) on delete set null,
  is_sample     boolean not null default false,
  created_at    timestamptz not null default now(),
  converted_at  timestamptz
);

create or replace function public.batch_converted_at() returns trigger
language plpgsql as $$
begin
  if new.status = 'converted' and (tg_op = 'INSERT' or old.status <> 'converted') then
    new.converted_at := now();
  end if;
  return new;
end $$;

create trigger batch_converted_at
  before insert or update on public.material_batches
  for each row execute function public.batch_converted_at();

-- ---------------------------------------------------------------------
-- 3. LISTINGS: items (reuse), skills (repair/services), products (ethical marketplace)
-- ---------------------------------------------------------------------
create table public.listings (
  id                uuid primary key default gen_random_uuid(),
  owner_id          uuid not null references public.profiles(id) on delete cascade,
  kind              text not null check (kind in ('item','skill','product')),
  mode              text not null check (mode in ('give','lend','sell','service')),
  category          text not null,
  title             text not null check (char_length(title) between 2 and 120),
  description       text,
  condition         text check (condition in ('new','good','fair','needs_repair')),
  photo_url         text,
  price             numeric(10,2) not null default 0 check (price >= 0),
  replacement_value numeric(10,2) not null default 0 check (replacement_value >= 0), -- cost if bought new / market rate
  weight_kg         numeric(8,2)  not null default 0 check (weight_kg >= 0),
  material_cost     numeric(10,2) not null default 0 check (material_cost >= 0),       -- marketplace price breakdown
  platform_fee      numeric(10,2) not null default 0 check (platform_fee >= 0),
  made_from_batch   uuid references public.material_batches(id) on delete set null,
  status            text not null default 'available'
                    check (status in ('available','reserved','completed','withdrawn')),
  created_by        uuid references public.profiles(id) on delete set null,
  is_sample         boolean not null default false,
  created_at        timestamptz not null default now(),
  constraint kind_mode_valid check (
       (kind = 'item'    and mode in ('give','lend','sell'))
    or (kind = 'skill'   and mode = 'service')
    or (kind = 'product' and mode = 'sell')),
  constraint give_is_free check (mode <> 'give' or price = 0),
  -- Ethical marketplace rules: platform fee at most 10%, maker share never negative
  constraint fair_fee   check (kind <> 'product' or platform_fee <= price * 0.10),
  constraint maker_paid check (kind <> 'product' or price >= material_cost + platform_fee)
);

-- ---------------------------------------------------------------------
-- 4. REQUESTS: what people need
-- ---------------------------------------------------------------------
create table public.requests (
  id           uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  kind         text not null check (kind in ('item','skill','product')),
  category     text not null,
  title        text not null check (char_length(title) between 2 and 120),
  description  text,
  max_budget   numeric(10,2) not null default 0 check (max_budget >= 0),
  status       text not null default 'open' check (status in ('open','matched','fulfilled','closed')),
  created_by   uuid references public.profiles(id) on delete set null,
  is_sample    boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
