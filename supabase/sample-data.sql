-- =====================================================================
-- SAHAKARYA: DEMONSTRATION (SAMPLE) DATA
-- Run ONCE in Supabase → SQL Editor.
--
-- What this adds: 15 sample members, 20 sample listings, 8 sample
-- needs, 4 sample material batches, 20 sample exchanges and sample
-- seva hours. Every row has is_sample = true.
--
-- What it does NOT do: touch any real member, listing or record.
-- Sample people only exchange with other sample people, so the status
-- of real listings never changes.
--
-- In the app every sample row shows a "Sample" badge. The public
-- Impact page leaves samples out unless "Include sample data" is ticked
-- (it then shows a warning banner).
--
-- To remove everything later: run sample-data-remove.sql
-- =====================================================================

begin;

do $$
begin
  if exists (select 1 from public.profiles where id = '00000000-0000-4000-8000-000000000101') then
    raise exception 'Sample data is already loaded. Run sample-data-remove.sql first if you want to reload it.';
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 1. Sample members (assisted members: no login, no phone number)
-- ---------------------------------------------------------------------
insert into public.profiles (id, full_name, member_type, locality, college_id_no, bio, role, verified, added_by, is_sample, created_at)
select v.id::uuid, v.full_name, v.member_type, v.locality, v.college_id_no, v.bio, v.role, true,
       (select id from public.profiles where role = 'admin' and not is_sample order by created_at limit 1),
       true, v.created_at::timestamptz
from (values
  ('00000000-0000-4000-8000-000000000101', 'Rupsa Pal',               'student',  'Ariadaha',      '712', null, 'member', '2026-12-02 11:05+05:30'),
  ('00000000-0000-4000-8000-000000000102', 'Arka Sen',                'student',  'Dakshineswar',  '688', null, 'member', '2026-12-02 11:20+05:30'),
  ('00000000-0000-4000-8000-000000000103', 'Megha Saha',              'student',  'Belghoria',     '741', null, 'member', '2026-12-02 12:40+05:30'),
  ('00000000-0000-4000-8000-000000000104', 'Sourav Dey',              'student',  'Noapara',       '659', null, 'member', '2026-12-02 13:15+05:30'),
  ('00000000-0000-4000-8000-000000000105', 'Ishita Mitra',            'student',  'Baranagar',     '702', null, 'member', '2026-12-02 15:30+05:30'),
  ('00000000-0000-4000-8000-000000000106', 'Mitali Ghosh',            'resident', 'Bonhooghly',    null,  null, 'member', '2026-12-02 17:10+05:30'),
  ('00000000-0000-4000-8000-000000000107', 'Ranjit Kar',              'resident', 'Baranagar',     null,  null, 'member', '2026-12-02 18:45+05:30'),
  ('00000000-0000-4000-8000-000000000108', 'Shampa Biswas',           'resident', 'Hela Battala',  null,  null, 'member', '2026-12-03 08:20+05:30'),
  ('00000000-0000-4000-8000-000000000109', 'Asim Halder',             'resident', 'Dakshineswar',  null,  null, 'member', '2026-12-03 09:30+05:30'),
  ('00000000-0000-4000-8000-000000000110', 'Ruma Sarkar',             'resident', 'Kaikhali',      null,  null, 'member', '2026-12-03 09:05+05:30'),
  ('00000000-0000-4000-8000-000000000111', 'Gopal Das',               'artisan',  'Bonhooghly',    null,  'Tailor, 20 years. Blouses, salwar suits, alterations.', 'member', '2026-12-02 15:50+05:30'),
  ('00000000-0000-4000-8000-000000000112', 'Bablu Naskar',            'artisan',  'Baranagar',     null,  'Cycle, fan and small electrical repair.',              'member', '2026-12-02 16:20+05:30'),
  ('00000000-0000-4000-8000-000000000113', 'Ankur Swanirbhar Gosthi', 'shg',      'Bonhooghly',    null,  'Women''s self-help group, 10 members. Stitching and handmade goods.', 'member', '2026-12-02 17:30+05:30'),
  ('00000000-0000-4000-8000-000000000114', 'Tanmoy Roy',              'student',  'Sodepur',       '667', null, 'volunteer', '2026-12-02 10:30+05:30'),
  ('00000000-0000-4000-8000-000000000115', 'Priyanka Das',            'student',  'Panihati',      '674', null, 'volunteer', '2026-12-02 10:45+05:30')
) as v(id, full_name, member_type, locality, college_id_no, bio, role, created_at);

-- ---------------------------------------------------------------------
-- 2. Sample material batches (waste-to-wealth)
-- ---------------------------------------------------------------------
insert into public.material_batches (id, donor_id, material_type, description, weight_kg, maker_id, status, logged_by, is_sample, created_at)
values
  ('00000000-0000-4000-8000-000000000201', '00000000-0000-4000-8000-000000000106', 'cloth',
   'Old sarees, dupattas and tailoring cut-pieces', 8.5,
   '00000000-0000-4000-8000-000000000113', 'converted', '00000000-0000-4000-8000-000000000114', true, '2026-12-02 17:40+05:30'),
  ('00000000-0000-4000-8000-000000000202', null, 'paper',
   'One-side-used printouts and old notebooks from college departments', 6.0,
   '00000000-0000-4000-8000-000000000104', 'converted', '00000000-0000-4000-8000-000000000115', true, '2026-12-03 12:10+05:30'),
  ('00000000-0000-4000-8000-000000000203', '00000000-0000-4000-8000-000000000109', 'paper',
   'Old newspapers and magazines', 4.0,
   '00000000-0000-4000-8000-000000000103', 'with_maker', '00000000-0000-4000-8000-000000000114', true, '2026-12-05 11:00+05:30'),
  ('00000000-0000-4000-8000-000000000204', '00000000-0000-4000-8000-000000000107', 'ewaste',
   'Dead mobile chargers, earphones and two old keypad phones', 2.4,
   null, 'collected', '00000000-0000-4000-8000-000000000115', true, '2026-12-05 15:40+05:30');

update public.material_batches set converted_at = '2026-12-04 16:00+05:30' where id = '00000000-0000-4000-8000-000000000201';
update public.material_batches set converted_at = '2026-12-05 13:00+05:30' where id = '00000000-0000-4000-8000-000000000202';

-- ---------------------------------------------------------------------
-- 3. Sample listings: items, skills, products
-- ---------------------------------------------------------------------
insert into public.listings (id, owner_id, kind, mode, category, title, description, condition,
                             price, replacement_value, weight_kg, material_cost, platform_fee,
                             made_from_batch, created_by, is_sample, created_at)
select v.id::uuid, v.owner::uuid, v.kind, v.mode, v.category, v.title, v.description, v.condition,
       v.price, v.repl, v.wt, v.mc, v.fee, v.batch::uuid, v.owner::uuid, true, v.created_at::timestamptz
from (values
  -- items
  ('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000102', 'item', 'give', 'books',
   'HC Verma Concepts of Physics, Vol 1 & 2', 'Class 11–12. A few pencil marks, otherwise clean.', 'good',
   0, 650, 1.2, 0, 0, null, '2026-12-02 14:05+05:30'),
  ('00000000-0000-4000-8000-000000000302', '00000000-0000-4000-8000-000000000106', 'item', 'give', 'clothes',
   '3 cotton sarees', 'Washed and ironed. Daily-wear tant sarees.', 'good',
   0, 900, 1.5, 0, 0, null, '2026-12-02 18:20+05:30'),
  ('00000000-0000-4000-8000-000000000303', '00000000-0000-4000-8000-000000000109', 'item', 'give', 'clothes',
   'Kids winter jackets (age 5–7), 2 pcs', 'My grandson has outgrown them.', 'fair',
   0, 800, 0.9, 0, 0, null, '2026-12-03 09:40+05:30'),
  ('00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000105', 'item', 'lend', 'electronics',
   'Casio fx-991ES scientific calculator', 'Can lend for exam season. Please return in 2–3 weeks.', 'good',
   0, 1250, 0.2, 0, 0, null, '2026-12-03 10:15+05:30'),
  ('00000000-0000-4000-8000-000000000305', '00000000-0000-4000-8000-000000000107', 'item', 'sell', 'household',
   'Hawkins 3L pressure cooker', 'Used 2 years, new gasket fitted.', 'good',
   300, 1400, 2.5, 0, 0, null, '2026-12-03 19:30+05:30'),
  ('00000000-0000-4000-8000-000000000306', '00000000-0000-4000-8000-000000000110', 'item', 'sell', 'furniture',
   'Wooden study table with drawer', 'Solid wood. Small scratches on top.', 'good',
   800, 3500, 12, 0, 0, null, '2026-12-04 08:50+05:30'),
  ('00000000-0000-4000-8000-000000000307', '00000000-0000-4000-8000-000000000103', 'item', 'give', 'study',
   'BA Economics (Hons) Sem 1–2 handwritten notes', 'Micro, macro and statistics. Neatly written.', 'good',
   0, 400, 0.8, 0, 0, null, '2026-12-04 12:30+05:30'),
  ('00000000-0000-4000-8000-000000000308', '00000000-0000-4000-8000-000000000104', 'item', 'give', 'toys',
   'Cricket bat (Kashmir willow, size 5)', null, 'fair',
   0, 600, 1.1, 0, 0, null, '2026-12-05 17:00+05:30'),
  ('00000000-0000-4000-8000-000000000309', '00000000-0000-4000-8000-000000000108', 'item', 'give', 'electronics',
   'Mixer grinder (motor needs repair)', 'Motor hums but does not run. Good for repair or parts.', 'needs_repair',
   0, 2500, 3.0, 0, 0, null, '2026-12-05 18:10+05:30'),
  -- skills
  ('00000000-0000-4000-8000-000000000310', '00000000-0000-4000-8000-000000000111', 'skill', 'service', 'tailoring',
   'Blouse stitching and alterations', 'Blouse ₹150, fall-pico ₹40, alterations from ₹50. Shop near Bonhooghly bazar, 10am–8pm.', null,
   150, 250, 0, 0, 0, null, '2026-12-02 16:00+05:30'),
  ('00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000112', 'skill', 'service', 'repair',
   'Cycle, fan and small electrical repair', 'Home visit in Baranagar–Bonhooghly. Visiting charge included.', null,
   120, 200, 0, 0, 0, null, '2026-12-02 16:30+05:30'),
  ('00000000-0000-4000-8000-000000000312', '00000000-0000-4000-8000-000000000105', 'skill', 'service', 'tutoring',
   'Spoken English for classes 6–10', 'Weekday evenings, 2 classes a week. Fee is per month.', null,
   500, 1200, 0, 0, 0, null, '2026-12-03 10:30+05:30'),
  ('00000000-0000-4000-8000-000000000313', '00000000-0000-4000-8000-000000000102', 'skill', 'service', 'computer',
   'Smartphone help for elders (UPI, WhatsApp, DigiLocker)', 'Free. I can come home or meet at the Sahakarya Corner.', null,
   0, 200, 0, 0, 0, null, '2026-12-03 11:00+05:30'),
  ('00000000-0000-4000-8000-000000000314', '00000000-0000-4000-8000-000000000101', 'skill', 'service', 'art',
   'Mehendi and alpana for occasions', 'Bridal and simple designs. Price is for both hands.', null,
   300, 600, 0, 0, 0, null, '2026-12-04 13:15+05:30'),
  ('00000000-0000-4000-8000-000000000315', '00000000-0000-4000-8000-000000000106', 'skill', 'service', 'cooking',
   'Home-cooked lunch tiffin (3 meals)', 'Rice, dal, sabji, fish or egg. ₹70 a meal, booked 3 at a time.', null,
   210, 360, 0, 0, 0, null, '2026-12-02 20:00+05:30'),
  -- products (ethical marketplace, made from the batches above)
  ('00000000-0000-4000-8000-000000000316', '00000000-0000-4000-8000-000000000113', 'product', 'sell', 'bags',
   'Saree-cloth tote bags (set of 2)', 'Stitched by Ankur SHG from donated old sarees. Double stitching.', 'new',
   180, 250, 0, 30, 15, '00000000-0000-4000-8000-000000000201', '2026-12-04 17:00+05:30'),
  ('00000000-0000-4000-8000-000000000317', '00000000-0000-4000-8000-000000000113', 'product', 'sell', 'decor',
   'Patchwork cushion cover (16×16 in)', 'Made from saree and dupatta cut-pieces.', 'new',
   220, 300, 0, 40, 20, '00000000-0000-4000-8000-000000000201', '2026-12-04 17:10+05:30'),
  ('00000000-0000-4000-8000-000000000318', '00000000-0000-4000-8000-000000000113', 'product', 'sell', 'bags',
   'Saree-cloth tote bags (set of 2)', 'Stitched by Ankur SHG from donated old sarees. Double stitching.', 'new',
   180, 250, 0, 30, 15, '00000000-0000-4000-8000-000000000201', '2026-12-04 17:20+05:30'),
  ('00000000-0000-4000-8000-000000000319', '00000000-0000-4000-8000-000000000104', 'product', 'sell', 'notebooks',
   'Recycled-paper notebooks, 5 pcs (80 pages each)', 'Hand-bound from one-side-used college printouts.', 'new',
   180, 300, 0, 30, 15, '00000000-0000-4000-8000-000000000202', '2026-12-05 13:30+05:30'),
  ('00000000-0000-4000-8000-000000000320', '00000000-0000-4000-8000-000000000104', 'product', 'sell', 'notebooks',
   'Recycled-paper notebooks, 5 pcs (80 pages each)', 'Hand-bound from one-side-used college printouts.', 'new',
   180, 300, 0, 30, 15, '00000000-0000-4000-8000-000000000202', '2026-12-05 13:35+05:30')
) as v(id, owner, kind, mode, category, title, description, condition, price, repl, wt, mc, fee, batch, created_at);

-- ---------------------------------------------------------------------
-- 4. Sample needs (requests)
-- ---------------------------------------------------------------------
insert into public.requests (id, requester_id, kind, category, title, description, max_budget, created_by, is_sample, created_at)
select v.id::uuid, v.who::uuid, v.kind, v.category, v.title, v.description, v.budget, v.who::uuid, true, v.created_at::timestamptz
from (values
  ('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000103', 'item',  'books',       'Class 11 Physics books', 'HC Verma or any reference book.', 0,    '2026-12-02 13:00+05:30'),
  ('00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000108', 'skill', 'repair',      'Ceiling fan not working', 'Fan makes noise and runs slowly.', 200, '2026-12-03 08:30+05:30'),
  ('00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000109', 'skill', 'computer',    'Help me set up UPI on my phone', null, 0,                         '2026-12-03 10:50+05:30'),
  ('00000000-0000-4000-8000-000000000404', '00000000-0000-4000-8000-000000000104', 'item',  'electronics', 'Scientific calculator for semester exam', 'Need it for 2–3 weeks only.', 0, '2026-12-03 09:00+05:30'),
  ('00000000-0000-4000-8000-000000000405', '00000000-0000-4000-8000-000000000107', 'item',  'furniture',   'Study table for my daughter (class 9)', null, 1000,               '2026-12-04 08:00+05:30'),
  ('00000000-0000-4000-8000-000000000406', '00000000-0000-4000-8000-000000000110', 'item',  'household',   'Sewing machine on loan for a month', null, 0,                     '2026-12-05 10:20+05:30'),
  ('00000000-0000-4000-8000-000000000407', '00000000-0000-4000-8000-000000000115', 'skill', 'tutoring',    'Accountancy tutor for class 12 (my brother)', null, 800,           '2026-12-05 12:00+05:30'),
  ('00000000-0000-4000-8000-000000000408', '00000000-0000-4000-8000-000000000106', 'item',  'other',       'Old school bags for children in our para', null, 0,               '2026-12-05 16:45+05:30')
) as v(id, who, kind, category, title, description, budget, created_at);

-- ---------------------------------------------------------------------
-- 5. Sample exchanges. Triggers fill provider, type, values and maker
--    earnings from the listing, and update listing/need statuses.
-- ---------------------------------------------------------------------
insert into public.exchanges (id, listing_id, request_id, provider_id, receiver_id, exchange_type, message, status, initiated_by, logged_by, is_sample)
select v.id::uuid, v.listing::uuid, v.req::uuid, l.owner_id, v.receiver::uuid, 'give', v.message, v.status,
       v.receiver::uuid, v.receiver::uuid, true
from (values
  -- completed
  ('00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-000000000103', 'I need these for class 11. Can collect from the Corner.', 'completed'),
  ('00000000-0000-4000-8000-000000000502', '00000000-0000-4000-8000-000000000302', null,                                   '00000000-0000-4000-8000-000000000110', 'Can I take these?', 'completed'),
  ('00000000-0000-4000-8000-000000000503', '00000000-0000-4000-8000-000000000303', null,                                   '00000000-0000-4000-8000-000000000108', 'For my nephew, thank you.', 'completed'),
  ('00000000-0000-4000-8000-000000000504', '00000000-0000-4000-8000-000000000304', '00000000-0000-4000-8000-000000000404', '00000000-0000-4000-8000-000000000104', 'Will return after the exam on the 20th.', 'completed'),
  ('00000000-0000-4000-8000-000000000505', '00000000-0000-4000-8000-000000000305', null,                                   '00000000-0000-4000-8000-000000000108', null, 'completed'),
  ('00000000-0000-4000-8000-000000000506', '00000000-0000-4000-8000-000000000310', null,                                   '00000000-0000-4000-8000-000000000110', 'Two blouses need alteration.', 'completed'),
  ('00000000-0000-4000-8000-000000000507', '00000000-0000-4000-8000-000000000310', null,                                   '00000000-0000-4000-8000-000000000105', 'One new blouse, I have the cloth.', 'completed'),
  ('00000000-0000-4000-8000-000000000508', '00000000-0000-4000-8000-000000000311', '00000000-0000-4000-8000-000000000402', '00000000-0000-4000-8000-000000000108', null, 'completed'),
  ('00000000-0000-4000-8000-000000000509', '00000000-0000-4000-8000-000000000312', null,                                   '00000000-0000-4000-8000-000000000109', 'For my son, class 8. First month.', 'completed'),
  ('00000000-0000-4000-8000-000000000510', '00000000-0000-4000-8000-000000000313', '00000000-0000-4000-8000-000000000403', '00000000-0000-4000-8000-000000000109', null, 'completed'),
  ('00000000-0000-4000-8000-000000000511', '00000000-0000-4000-8000-000000000315', null,                                   '00000000-0000-4000-8000-000000000107', null, 'completed'),
  ('00000000-0000-4000-8000-000000000512', '00000000-0000-4000-8000-000000000316', null,                                   '00000000-0000-4000-8000-000000000105', null, 'completed'),
  ('00000000-0000-4000-8000-000000000513', '00000000-0000-4000-8000-000000000317', null,                                   '00000000-0000-4000-8000-000000000107', null, 'completed'),
  ('00000000-0000-4000-8000-000000000514', '00000000-0000-4000-8000-000000000319', null,                                   '00000000-0000-4000-8000-000000000102', 'Need these for practical notes.', 'completed'),
  ('00000000-0000-4000-8000-000000000515', '00000000-0000-4000-8000-000000000307', null,                                   '00000000-0000-4000-8000-000000000115', 'Taking Eco as minor, these will help a lot.', 'completed'),
  -- still in progress
  ('00000000-0000-4000-8000-000000000516', '00000000-0000-4000-8000-000000000306', '00000000-0000-4000-8000-000000000405', '00000000-0000-4000-8000-000000000107', 'Can pick it up on Sunday with a van.', 'accepted'),
  ('00000000-0000-4000-8000-000000000517', '00000000-0000-4000-8000-000000000314', null,                                   '00000000-0000-4000-8000-000000000115', 'For my cousin''s wedding on 12 Dec.', 'requested'),
  ('00000000-0000-4000-8000-000000000518', '00000000-0000-4000-8000-000000000308', null,                                   '00000000-0000-4000-8000-000000000114', null, 'requested'),
  -- declined by the provider
  ('00000000-0000-4000-8000-000000000519', '00000000-0000-4000-8000-000000000311', null,                                   '00000000-0000-4000-8000-000000000101', 'My laptop screen is not working, can you check?', 'declined'),
  -- accepted, then the buyer did not turn up (cancelled below)
  ('00000000-0000-4000-8000-000000000520', '00000000-0000-4000-8000-000000000318', null,                                   '00000000-0000-4000-8000-000000000109', 'Will collect tomorrow.', 'accepted')
) as v(id, listing, req, receiver, message, status)
join public.listings l on l.id = v.listing::uuid;

update public.exchanges set status = 'cancelled' where id = '00000000-0000-4000-8000-000000000520';

-- Realistic timestamps (status is unchanged, so triggers leave them alone)
update public.exchanges x
set created_at = t.c::timestamptz, accepted_at = t.a::timestamptz, completed_at = t.d::timestamptz
from (values
  ('00000000-0000-4000-8000-000000000501', '2026-12-02 14:40+05:30', '2026-12-02 15:10+05:30', '2026-12-03 11:30+05:30'),
  ('00000000-0000-4000-8000-000000000502', '2026-12-02 19:00+05:30', '2026-12-02 20:15+05:30', '2026-12-03 12:00+05:30'),
  ('00000000-0000-4000-8000-000000000503', '2026-12-03 10:05+05:30', '2026-12-03 11:00+05:30', '2026-12-04 11:45+05:30'),
  ('00000000-0000-4000-8000-000000000504', '2026-12-03 10:25+05:30', '2026-12-03 10:50+05:30', '2026-12-03 16:20+05:30'),
  ('00000000-0000-4000-8000-000000000505', '2026-12-03 20:10+05:30', '2026-12-03 21:00+05:30', '2026-12-04 18:30+05:30'),
  ('00000000-0000-4000-8000-000000000506', '2026-12-03 09:30+05:30', '2026-12-03 10:00+05:30', '2026-12-04 17:00+05:30'),
  ('00000000-0000-4000-8000-000000000507', '2026-12-04 15:00+05:30', '2026-12-04 15:40+05:30', '2026-12-05 18:00+05:30'),
  ('00000000-0000-4000-8000-000000000508', '2026-12-03 08:45+05:30', '2026-12-03 09:10+05:30', '2026-12-03 13:30+05:30'),
  ('00000000-0000-4000-8000-000000000509', '2026-12-03 12:00+05:30', '2026-12-03 13:20+05:30', '2026-12-05 19:30+05:30'),
  ('00000000-0000-4000-8000-000000000510', '2026-12-03 11:10+05:30', '2026-12-03 11:30+05:30', '2026-12-03 17:00+05:30'),
  ('00000000-0000-4000-8000-000000000511', '2026-12-03 07:30+05:30', '2026-12-03 08:00+05:30', '2026-12-05 14:00+05:30'),
  ('00000000-0000-4000-8000-000000000512', '2026-12-04 18:00+05:30', '2026-12-04 19:00+05:30', '2026-12-05 11:00+05:30'),
  ('00000000-0000-4000-8000-000000000513', '2026-12-04 20:00+05:30', '2026-12-05 09:30+05:30', '2026-12-05 12:30+05:30'),
  ('00000000-0000-4000-8000-000000000514', '2026-12-05 14:00+05:30', '2026-12-05 14:20+05:30', '2026-12-05 16:00+05:30'),
  ('00000000-0000-4000-8000-000000000515', '2026-12-04 13:00+05:30', '2026-12-04 14:00+05:30', '2026-12-05 10:30+05:30'),
  ('00000000-0000-4000-8000-000000000516', '2026-12-04 09:30+05:30', '2026-12-04 12:00+05:30', null),
  ('00000000-0000-4000-8000-000000000517', '2026-12-05 20:10+05:30', null,                     null),
  ('00000000-0000-4000-8000-000000000518', '2026-12-06 08:40+05:30', null,                     null),
  ('00000000-0000-4000-8000-000000000519', '2026-12-04 10:00+05:30', null,                     null),
  ('00000000-0000-4000-8000-000000000520', '2026-12-04 18:30+05:30', '2026-12-04 19:00+05:30', null)
) as t(id, c, a, d)
where x.id = t.id::uuid;

-- ---------------------------------------------------------------------
-- 6. Sample seva hours (sample volunteers only)
-- ---------------------------------------------------------------------
insert into public.seva_hours (volunteer_id, activity, hours, served_on, approved, is_sample, created_at)
values
  ('00000000-0000-4000-8000-000000000114', 'Sorted and weighed donated cloth',                          2.0, '2026-12-02', true,  true, '2026-12-02 19:00+05:30'),
  ('00000000-0000-4000-8000-000000000114', 'Sahakarya Corner duty: registered members, logged hand-overs', 3.0, '2026-12-03', true,  true, '2026-12-03 17:00+05:30'),
  ('00000000-0000-4000-8000-000000000115', 'Helped elders register at the Corner',                      2.5, '2026-12-03', true,  true, '2026-12-03 17:10+05:30'),
  ('00000000-0000-4000-8000-000000000115', 'Collected used printouts from departments',                 1.5, '2026-12-03', true,  true, '2026-12-03 17:20+05:30'),
  ('00000000-0000-4000-8000-000000000114', 'Sahakarya Corner duty',                                     3.0, '2026-12-05', true,  true, '2026-12-05 17:00+05:30'),
  ('00000000-0000-4000-8000-000000000115', 'Sahakarya Corner duty',                                     3.0, '2026-12-05', true,  true, '2026-12-05 17:05+05:30'),
  ('00000000-0000-4000-8000-000000000115', 'Put up posters in Bonhooghly market',                       2.0, '2026-12-06', false, true, '2026-12-06 09:30+05:30');

commit;

-- Check: real figures (unchanged) and figures with samples
select public.impact_stats(false) as real_only, public.impact_stats(true) as with_samples;
