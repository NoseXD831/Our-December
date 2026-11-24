-- ============================================================================
-- 0005_activity_and_site_assets.sql
-- 1) activity_log: a simple record of what the public page does — every time
--    a day is tapped, we log whether it was actually opened or still locked.
--    Only the admin (authenticated) can read it; the public app can only
--    write to it indirectly through mark_gift_opened(), never read it.
-- 2) A storage policy for "site assets" (e.g. a custom background image) —
--    these aren't secret gift content, so anon can read anything under the
--    "site/" path in the bucket, unconditionally.
-- ============================================================================

create table if not exists public.activity_log (
  id         uuid primary key default gen_random_uuid(),
  day_number integer not null,
  event_type text not null check (event_type in ('opened', 'locked_attempt')),
  created_at timestamptz not null default now()
);

create index if not exists activity_log_created_at_idx on public.activity_log (created_at desc);

alter table public.activity_log enable row level security;
revoke all on public.activity_log from anon;
grant select on public.activity_log to authenticated;

drop policy if exists "admin read activity" on public.activity_log;
create policy "admin read activity"
  on public.activity_log
  for select
  to authenticated
  using (true);

-- Recreate mark_gift_opened so every tap from the public page logs an event.
create or replace function public.mark_gift_opened(p_day_number integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_unlocked boolean;
begin
  update public.gifts
  set opened_at = now()
  where day_number = p_day_number
    and enabled = true
    and unlock_at <= now()
    and opened_at is null;

  select exists(
    select 1 from public.gifts
    where day_number = p_day_number and enabled = true and unlock_at <= now()
  ) into v_unlocked;

  insert into public.activity_log (day_number, event_type)
  values (p_day_number, case when v_unlocked then 'opened' else 'locked_attempt' end);

  return public.get_gift(p_day_number);
end;
$$;

grant execute on function public.mark_gift_opened(integer) to anon, authenticated;

-- Site assets (background image, etc.) under gift-media/site/* — not secret,
-- readable by anyone, unlike per-gift media which stays gated by unlock_at.
drop policy if exists "public read site assets" on storage.objects;
create policy "public read site assets"
  on storage.objects
  for select
  to anon
  using (
    bucket_id = 'gift-media'
    and name like 'site/%'
  );
