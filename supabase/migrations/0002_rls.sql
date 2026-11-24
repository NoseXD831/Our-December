-- ============================================================================
-- 0002_rls.sql
-- Row Level Security.
--
-- Design goal (see brief, section 17 "SEGURIDAD DE LOS REGALOS FUTUROS"):
-- the public app must not be able to download future gift content, even by
-- inspecting network requests or DevTools. We achieve this by NOT granting
-- the anon role any direct SELECT on gifts/gift_items at all. Instead:
--
--   - `public.get_gift_statuses()` is a SECURITY DEFINER function that
--     returns ONLY metadata (day_number, enabled, unlock_at, is_configured,
--     opened_at) for all 24 days, regardless of lock state. This is what
--     renders the calendar grid and its LOCKED/AVAILABLE/OPENED/UNCONFIGURED
--     states.
--
--   - `public.get_gift(p_day_number)` is a SECURITY DEFINER function that
--     returns the full gift + its items as jsonb, but ONLY computes and
--     returns that payload if the gift is enabled AND unlock_at <= now()
--     (evaluated in the database, in UTC, so it cannot be fooled by a
--     visitor's local clock or timezone). For a locked or unconfigured day
--     it returns null — no row, no title, no content is ever produced.
--
-- Authenticated (the admin, who signs in via Supabase Auth — there is no
-- public sign-up) gets full direct table access via RLS, which is what the
-- admin panel uses for CRUD.
-- ============================================================================

alter table public.gifts enable row level security;
alter table public.gift_items enable row level security;
alter table public.site_settings enable row level security;

-- No direct grants to anon on the base tables: the only way anon reaches
-- gift data is through the SECURITY DEFINER functions below.
revoke all on public.gifts from anon;
revoke all on public.gift_items from anon;

-- ---------------------------------------------------------------------------
-- Authenticated (admin) policies: full CRUD.
-- ---------------------------------------------------------------------------
drop policy if exists "admin full access gifts" on public.gifts;
create policy "admin full access gifts"
  on public.gifts
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "admin full access gift_items" on public.gift_items;
create policy "admin full access gift_items"
  on public.gift_items
  for all
  to authenticated
  using (true)
  with check (true);

-- Site settings: anyone can read (site title/subtitle/appearance are not
-- secret), only authenticated can write.
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings"
  on public.site_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin write settings" on public.site_settings;
create policy "admin write settings"
  on public.site_settings
  for all
  to authenticated
  using (true)
  with check (true);

-- ---------------------------------------------------------------------------
-- Public metadata function: safe for every visitor, every day, always.
-- ---------------------------------------------------------------------------
create or replace function public.get_gift_statuses()
returns table (
  day_number    integer,
  enabled       boolean,
  unlock_at     timestamptz,
  is_configured boolean,
  opened_at     timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select
    d.day_number,
    coalesce(g.enabled, false)                                        as enabled,
    g.unlock_at,
    (g.id is not null and (
      coalesce(nullif(trim(g.title), ''), '') <> ''
      or exists (select 1 from public.gift_items gi where gi.gift_id = g.id)
    ))                                                                 as is_configured,
    g.opened_at
  from generate_series(1, 24) as d(day_number)
  left join public.gifts g on g.day_number = d.day_number
  order by d.day_number;
$$;

grant execute on function public.get_gift_statuses() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Public content function: only returns a payload once truly unlocked.
-- ---------------------------------------------------------------------------
create or replace function public.get_gift(p_day_number integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gift public.gifts%rowtype;
  v_result jsonb;
begin
  select * into v_gift
  from public.gifts
  where day_number = p_day_number
    and enabled = true
    and unlock_at <= now();

  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'day_number', v_gift.day_number,
    'title', v_gift.title,
    'description', v_gift.description,
    'unlock_at', v_gift.unlock_at,
    'opened_at', v_gift.opened_at,
    'items', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', gi.id,
            'type', gi.type,
            'content', gi.content,
            'media_path', gi.media_path,
            'sort_order', gi.sort_order
          )
          order by gi.sort_order, gi.created_at
        )
        from public.gift_items gi
        where gi.gift_id = v_gift.id
      ),
      '[]'::jsonb
    )
  )
  into v_result;

  return v_result;
end;
$$;

grant execute on function public.get_gift(integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Mark-as-opened: records the first time an unlocked gift is actually
-- revealed in the UI. Separate from get_gift so "preview" calls from the
-- admin panel (which go through direct table access, not this function)
-- never affect the public opened state.
-- ---------------------------------------------------------------------------
create or replace function public.mark_gift_opened(p_day_number integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  update public.gifts
  set opened_at = now()
  where day_number = p_day_number
    and enabled = true
    and unlock_at <= now()
    and opened_at is null;

  return public.get_gift(p_day_number);
end;
$$;

grant execute on function public.mark_gift_opened(integer) to anon, authenticated;
