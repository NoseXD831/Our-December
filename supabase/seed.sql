-- ============================================================================
-- seed.sql (OPTIONAL, DEV ONLY)
--
-- Neutral technical placeholders for local testing. Nothing romantic is
-- invented here, per the project brief. Easy to remove: just delete the
-- rows this inserts (see DELETE statement at the bottom, commented out).
--
-- This file is NOT run automatically by `supabase db push`. Run it
-- explicitly with:
--   supabase db execute -f supabase/seed.sql
-- only if you want sample rows while developing locally.
-- ============================================================================

insert into public.gifts (day_number, title, description, unlock_at, enabled)
values
  (1, 'Regalo de prueba', 'Contenido de prueba', now() - interval '1 day', true),
  (2, 'Regalo de prueba', 'Contenido de prueba', now() + interval '5 days', true)
on conflict (day_number) do nothing;

insert into public.gift_items (gift_id, type, content, sort_order)
select id, 'text', 'Contenido de prueba', 0
from public.gifts
where day_number in (1, 2)
on conflict do nothing;

-- To remove the seed data:
-- delete from public.gifts where day_number in (1, 2) and title = 'Regalo de prueba';
