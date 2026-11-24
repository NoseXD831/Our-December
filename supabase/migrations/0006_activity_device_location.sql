-- ============================================================================
-- 0006_activity_device_location.sql
-- Adds device + approximate location (IP-based city/country, sent by the
-- browser itself — no GPS permission prompt, nothing invasive) to each
-- activity_log row.
-- ============================================================================

alter table public.activity_log add column if not exists device_label text;
alter table public.activity_log add column if not exists location_label text;

drop function if exists public.mark_gift_opened(integer);

create or replace function public.mark_gift_opened(
  p_day_number integer,
  p_device text default null,
  p_location text default null
)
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

  insert into public.activity_log (day_number, event_type, device_label, location_label)
  values (
    p_day_number,
    case when v_unlocked then 'opened' else 'locked_attempt' end,
    p_device,
    p_location
  );

  return public.get_gift(p_day_number);
end;
$$;

grant execute on function public.mark_gift_opened(integer, text, text) to anon, authenticated;
