-- =====================================================================
-- Run ONCE in Supabase → SQL Editor.
-- Part A: only volunteers/admins may mark records as "sample".
-- Part B: delete the two test accounts and everything they created.
-- =====================================================================

-- ---------- Part A ----------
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

-- ---------- Part B ----------
-- Deleting the profiles cascades to their listings, requests, exchanges and seva hours.
delete from public.profiles
where user_id in (select id from auth.users where email like 'test-%@sahakarya.test');

delete from auth.users where email like 'test-%@sahakarya.test';

-- Should show your real numbers only (all zero except members = 1):
select public.impact_stats();
