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
-- 5. EXCHANGES: the ledger. Every completed row is impact evidence.
-- ---------------------------------------------------------------------
create table public.exchanges (
  id                uuid primary key default gen_random_uuid(),
  listing_id        uuid references public.listings(id) on delete set null,
  request_id        uuid references public.requests(id) on delete set null,
  provider_id       uuid not null references public.profiles(id) on delete cascade,
  receiver_id       uuid not null references public.profiles(id) on delete cascade,
  exchange_type     text not null check (exchange_type in ('give','lend','sell','service','product_sale')),
  replacement_value numeric(10,2) not null default 0 check (replacement_value >= 0),
  amount_paid       numeric(10,2) not null default 0 check (amount_paid >= 0),
  maker_earning     numeric(10,2) not null default 0 check (maker_earning >= 0),
  weight_kg         numeric(8,2)  not null default 0 check (weight_kg >= 0),
  message           text,
  status            text not null default 'requested'
                    check (status in ('requested','accepted','completed','declined','cancelled')),
  initiated_by      uuid references public.profiles(id) on delete set null,
  logged_by         uuid references public.profiles(id) on delete set null,
  is_sample         boolean not null default false,
  created_at        timestamptz not null default now(),
  accepted_at       timestamptz,
  completed_at      timestamptz,
  constraint different_people check (provider_id <> receiver_id)
);

-- Fill values from the listing so the ledger is consistent.
create or replace function public.a_exchange_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  l public.listings;
begin
  if new.listing_id is null then
    if new.exchange_type in ('service','product_sale') then
      new.maker_earning := new.amount_paid;
    end if;
    return new;
  end if;

  select * into l from public.listings where id = new.listing_id;
  if l.id is null then raise exception 'Listing not found'; end if;

  if tg_op = 'INSERT' then
    if l.status <> 'available' then
      raise exception 'This listing is no longer available';
    end if;
    new.provider_id   := l.owner_id;
    new.exchange_type := case when l.kind = 'skill'   then 'service'
                              when l.kind = 'product' then 'product_sale'
                              else l.mode end;
    if new.replacement_value = 0 then new.replacement_value := l.replacement_value; end if;
    if new.amount_paid = 0       then new.amount_paid       := l.price; end if;
    if new.weight_kg = 0         then new.weight_kg         := l.weight_kg; end if;
    new.is_sample := new.is_sample or l.is_sample;
  end if;

  new.maker_earning := case
    when l.kind = 'product' then greatest(new.amount_paid - l.material_cost - l.platform_fee, 0)
    when l.kind = 'skill'   then new.amount_paid
    else 0 end;
  return new;
end $$;

-- Who may move an exchange between states.
create or replace function public.b_exchange_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  me    uuid    := public.my_profile_id();
  staff boolean := public.is_staff();
begin
  if tg_op = 'INSERT' then
    new.initiated_by := coalesce(me, new.initiated_by);
    new.logged_by    := coalesce(me, new.logged_by);
    if new.status in ('accepted','completed') then new.accepted_at := now(); end if;
    if new.status = 'completed' then new.completed_at := now(); end if;
    return new;
  end if;

  if auth.uid() is not null and not staff then
    if new.provider_id <> old.provider_id or new.receiver_id <> old.receiver_id
       or new.listing_id is distinct from old.listing_id then
      raise exception 'Exchange parties cannot be changed';
    end if;
    if old.status in ('completed','declined','cancelled') then
      raise exception 'This exchange is already closed';
    end if;
    if new.status <> old.status then
      if new.status = 'requested' then
        raise exception 'Invalid status change';
      elsif new.status in ('accepted','declined') and (old.status <> 'requested' or me = old.initiated_by) then
        raise exception 'The other person must accept or decline';
      elsif new.status = 'cancelled' and old.status = 'requested' and me <> old.initiated_by then
        raise exception 'Decline the request instead';
      elsif new.status = 'completed' and (old.status <> 'accepted' or me <> old.provider_id) then
        raise exception 'Only the giver can mark an accepted exchange as completed';
      end if;
    end if;
  end if;

  if new.status <> old.status then
    if new.status = 'accepted'  then new.accepted_at  := now(); end if;
    if new.status = 'completed' then
      new.completed_at := now();
      new.accepted_at  := coalesce(new.accepted_at, now());
    end if;
  end if;
  return new;
end $$;

create trigger a_exchange_defaults before insert or update on public.exchanges
  for each row execute function public.a_exchange_defaults();
create trigger b_exchange_guard before insert or update on public.exchanges
  for each row execute function public.b_exchange_guard();

-- Keep listing and request status in step with exchanges.
create or replace function public.exchange_sync() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  l public.listings;
begin
  if tg_op = 'UPDATE' and new.status = old.status then return null; end if;
  if new.listing_id is not null then
    select * into l from public.listings where id = new.listing_id;
  end if;

  if new.status = 'requested' then
    if new.request_id is not null then
      update public.requests set status = 'matched' where id = new.request_id and status = 'open';
    end if;
  elsif new.status = 'accepted' then
    if l.id is not null and l.kind in ('item','product') then
      update public.listings set status = 'reserved' where id = l.id and status = 'available';
    end if;
    if new.request_id is not null then
      update public.requests set status = 'matched' where id = new.request_id and status = 'open';
    end if;
  elsif new.status = 'completed' then
    if l.id is not null and l.kind in ('item','product') then
      update public.listings set status = 'completed' where id = l.id;
    end if;
    if new.request_id is not null then
      update public.requests set status = 'fulfilled' where id = new.request_id;
    end if;
  elsif new.status in ('declined','cancelled') then
    if l.id is not null and l.status = 'reserved' and not exists (
        select 1 from public.exchanges
        where listing_id = l.id and status = 'accepted' and id <> new.id) then
      update public.listings set status = 'available' where id = l.id;
    end if;
    if new.request_id is not null and not exists (
        select 1 from public.exchanges
        where request_id = new.request_id and status in ('requested','accepted') and id <> new.id) then
      update public.requests set status = 'open' where id = new.request_id and status = 'matched';
    end if;
  end if;
  return null;
end $$;

create trigger exchange_sync after insert or update on public.exchanges
  for each row execute function public.exchange_sync();

-- ---------------------------------------------------------------------
-- 6. SEVA: volunteer hours
-- ---------------------------------------------------------------------
create table public.seva_hours (
  id           uuid primary key default gen_random_uuid(),
  volunteer_id uuid not null references public.profiles(id) on delete cascade,
  activity     text not null,
  hours        numeric(4,1) not null check (hours > 0 and hours <= 12),
  served_on    date not null default current_date,
  approved     boolean not null default false,
  is_sample    boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 7. MATCHING
-- ---------------------------------------------------------------------
create or replace function public.find_matches(p_request uuid)
returns setof public.listings
language sql stable set search_path = public, extensions as $$
  select l.*
  from public.listings l
  join public.requests r on r.id = p_request
  where l.status = 'available'
    and l.kind = r.kind
    and l.owner_id <> r.requester_id
    and (l.category = r.category or extensions.similarity(l.title, r.title) > 0.2)
  order by (l.category = r.category) desc,
           extensions.similarity(l.title || ' ' || coalesce(l.description, ''),
                                 r.title || ' ' || coalesce(r.description, '')) desc,
           l.created_at desc
  limit 10
$$;

create or replace function public.find_needs(p_listing uuid)
returns setof public.requests
language sql stable set search_path = public, extensions as $$
  select r.*
  from public.requests r
  join public.listings l on l.id = p_listing
  where r.status = 'open'
    and r.kind = l.kind
    and r.requester_id <> l.owner_id
    and (r.category = l.category or extensions.similarity(l.title, r.title) > 0.2)
  order by (r.category = l.category) desc,
           extensions.similarity(l.title, r.title) desc,
           r.created_at desc
  limit 10
$$;

-- ---------------------------------------------------------------------
-- 8. IMPACT LEDGER (public numbers, no personal data)
-- ---------------------------------------------------------------------
create or replace function public.impact_stats(include_samples boolean default false)
returns json
language sql stable security definer set search_path = public as $$
  with
  p  as (select * from public.profiles         where include_samples or not is_sample),
  l  as (select * from public.listings         where include_samples or not is_sample),
  r  as (select * from public.requests         where include_samples or not is_sample),
  ea as (select * from public.exchanges        where include_samples or not is_sample),
  e  as (select * from ea where status = 'completed'),
  b  as (select * from public.material_batches where include_samples or not is_sample),
  s  as (select * from public.seva_hours       where approved and (include_samples or not is_sample))
  select json_build_object(
    'members',            (select count(*) from p),
    'verified_members',   (select count(*) from p where verified),
    'members_by_type',    (select coalesce(json_object_agg(member_type, c), '{}'::json)
                           from (select member_type, count(*) c from p group by member_type) x),
    'items_listed',       (select count(*) from l where kind = 'item'),
    'skills_listed',      (select count(*) from l where kind = 'skill'),
    'products_listed',    (select count(*) from l where kind = 'product'),
    'requests_posted',    (select count(*) from r),
    'requests_fulfilled', (select count(*) from r where status = 'fulfilled'),
    'exchanges_completed',(select count(*) from e),
    'exchanges_by_type',  (select coalesce(json_object_agg(exchange_type, c), '{}'::json)
                           from (select exchange_type, count(*) c from e group by exchange_type) x),
    'money_saved',        (select coalesce(sum(greatest(replacement_value - amount_paid, 0)), 0) from e),
    'income_earned',      (select coalesce(sum(maker_earning), 0) from e),
    'material_collected_kg', (select coalesce(sum(weight_kg), 0) from b),
    'batches_converted',  (select count(*) from b where status = 'converted'),
    'waste_diverted_kg',  (select coalesce(sum(weight_kg), 0) from e where exchange_type in ('give','lend','sell'))
                        + (select coalesce(sum(weight_kg), 0) from b),
    'seva_hours',         (select coalesce(sum(hours), 0) from s),
    'values', json_build_object(
      'aparigraha', json_build_object(
          'gives',       (select count(*) from e where exchange_type = 'give'),
          'value_given', (select coalesce(sum(replacement_value), 0) from e where exchange_type = 'give')),
      'seva', json_build_object(
          'hours',       (select coalesce(sum(hours), 0) from s),
          'volunteers',  (select count(distinct volunteer_id) from s)),
      'cooperation', json_build_object(
          'lends',       (select count(*) from e where exchange_type = 'lend'),
          'connections', (select count(distinct (least(provider_id, receiver_id), greatest(provider_id, receiver_id))) from e)),
      'dignity_of_labour', json_build_object(
          'jobs',        (select count(*) from e where exchange_type in ('service','product_sale')),
          'income',      (select coalesce(sum(maker_earning), 0) from e)),
      'integrity', json_build_object(
          'kept',        (select count(*) from ea where status = 'completed'),
          'broken',      (select count(*) from ea where status = 'cancelled' and accepted_at is not null))
    )
  )
$$;

-- Only volunteers/admins may mark records as "sample" (excluded from impact).
create or replace function public.protect_sample_flag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_staff() then return new; end if;
  if tg_op = 'INSERT' and new.is_sample then
    raise exception 'Only volunteers or admins can create sample records';
  end if;
  if tg_op = 'UPDATE' and new.is_sample is distinct from old.is_sample then
    raise exception 'Only volunteers or admins can change the sample flag';
  end if;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','listings','requests','exchanges','material_batches','seva_hours'] loop
    execute format('drop trigger if exists protect_sample_flag on public.%I', t);
    execute format('create trigger protect_sample_flag before insert or update on public.%I
                    for each row execute function public.protect_sample_flag()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 9. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.listings         enable row level security;
alter table public.requests         enable row level security;
alter table public.exchanges        enable row level security;
alter table public.material_batches enable row level security;
alter table public.seva_hours       enable row level security;

-- profiles
create policy profiles_read   on public.profiles for select to authenticated using (true);
create policy profiles_add    on public.profiles for insert to authenticated
  with check (public.is_staff() and user_id is null and role = 'member');
create policy profiles_edit   on public.profiles for update to authenticated
  using (user_id = auth.uid() or public.is_staff())
  with check (user_id = auth.uid() or public.is_staff());
create policy profiles_delete on public.profiles for delete to authenticated using (public.is_admin());

-- contacts
create policy contacts_read on public.profile_contacts for select to authenticated using (
  profile_id = public.my_profile_id()
  or public.is_staff()
  or exists (
    select 1 from public.exchanges e
    where e.status in ('accepted','completed')
      and ((e.provider_id = public.my_profile_id() and e.receiver_id = profile_contacts.profile_id)
        or (e.receiver_id = public.my_profile_id() and e.provider_id = profile_contacts.profile_id))));
create policy contacts_add  on public.profile_contacts for insert to authenticated
  with check (profile_id = public.my_profile_id() or public.is_staff());
create policy contacts_edit on public.profile_contacts for update to authenticated
  using (profile_id = public.my_profile_id() or public.is_staff());

-- listings
create policy listings_read   on public.listings for select to authenticated using (true);
create policy listings_add    on public.listings for insert to authenticated
  with check (owner_id = public.my_profile_id() or public.is_staff());
create policy listings_edit   on public.listings for update to authenticated
  using (owner_id = public.my_profile_id() or public.is_staff());
create policy listings_delete on public.listings for delete to authenticated
  using (owner_id = public.my_profile_id() or public.is_staff());

-- requests
create policy requests_read   on public.requests for select to authenticated using (true);
create policy requests_add    on public.requests for insert to authenticated
  with check (requester_id = public.my_profile_id() or public.is_staff());
create policy requests_edit   on public.requests for update to authenticated
  using (requester_id = public.my_profile_id() or public.is_staff());
create policy requests_delete on public.requests for delete to authenticated
  using (requester_id = public.my_profile_id() or public.is_staff());

-- exchanges
create policy exchanges_read on public.exchanges for select to authenticated
  using (public.my_profile_id() in (provider_id, receiver_id) or public.is_staff());
create policy exchanges_add  on public.exchanges for insert to authenticated
  with check (public.is_staff()
              or (public.my_profile_id() in (provider_id, receiver_id) and status = 'requested'));
create policy exchanges_edit on public.exchanges for update to authenticated
  using (public.my_profile_id() in (provider_id, receiver_id) or public.is_staff());

-- material batches
create policy batches_read   on public.material_batches for select to authenticated using (true);
create policy batches_add    on public.material_batches for insert to authenticated with check (public.is_staff());
create policy batches_edit   on public.material_batches for update to authenticated using (public.is_staff());
create policy batches_delete on public.material_batches for delete to authenticated using (public.is_admin());

-- seva hours
create policy seva_read    on public.seva_hours for select to authenticated using (true);
create policy seva_add     on public.seva_hours for insert to authenticated
  with check (public.is_staff() or (volunteer_id = public.my_profile_id() and approved = false));
create policy seva_approve on public.seva_hours for update to authenticated using (public.is_admin());
create policy seva_delete  on public.seva_hours for delete to authenticated
  using (public.is_admin() or (volunteer_id = public.my_profile_id() and approved = false));

-- ---------------------------------------------------------------------
-- 10. GRANTS
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.impact_stats(boolean) to anon, authenticated;
grant execute on function public.find_matches(uuid), public.find_needs(uuid),
                          public.my_profile_id(), public.is_staff(), public.is_admin() to authenticated;

-- ---------------------------------------------------------------------
-- 11. PHOTO STORAGE
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy photos_read   on storage.objects for select using (bucket_id = 'photos');
create policy photos_upload on storage.objects for insert to authenticated with check (bucket_id = 'photos');
