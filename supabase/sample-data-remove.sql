-- =====================================================================
-- SAHAKARYA: remove ALL sample data. Real records are not touched.
-- Run in Supabase → SQL Editor.
-- =====================================================================
begin;
delete from public.exchanges        where is_sample;
delete from public.seva_hours       where is_sample;
delete from public.listings         where is_sample;
delete from public.requests         where is_sample;
delete from public.material_batches where is_sample;
delete from public.profiles         where is_sample;
commit;

select public.impact_stats(false) as real_only;
