-- ============================================================================
-- 0001_schema.sql
-- Core schema: gifts, gift_items, site_settings.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- gifts: one row per calendar day (1-24).
-- ---------------------------------------------------------------------------
create table if not exists public.gifts (
  id           uuid primary key default gen_random_uuid(),
  day_number   integer not null check (day_number between 1 and 24),
  title        text,
  description  text,
  unlock_at    timestamptz not null,
  enabled      boolean not null default false,
  opened_at    timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint gifts_day_number_unique unique (day_number)
);

comment on table public.gifts is
  'One row per calendar day. title/description are PROTECTED CONTENT and must never '
  'be selectable by anon before unlock_at — see 0002_rls.sql.';

-- ---------------------------------------------------------------------------
-- gift_items: ordered content blocks belonging to a gift.
-- ---------------------------------------------------------------------------
create table if not exists public.gift_items (
  id          uuid primary key default gen_random_uuid(),
  gift_id     uuid not null references public.gifts(id) on delete cascade,
  type        text not null check (type in ('text', 'image', 'gif', 'video', 'audio', 'link')),
  content     text,
  media_path  text,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists gift_items_gift_id_idx on public.gift_items (gift_id, sort_order);

comment on table public.gift_items is
  'Ordered content blocks for a gift (text/image/gif/video/audio/link). PROTECTED CONTENT.';

-- ---------------------------------------------------------------------------
-- site_settings: singleton row for general site configuration.
-- ---------------------------------------------------------------------------
create table if not exists public.site_settings (
  id                   boolean primary key default true,
  site_title           text not null default 'Un regalo para ti',
  site_subtitle        text not null default '',
  intro_text           text,
  calendar_start_date  date not null default current_date,
  theme                jsonb not null default '{}'::jsonb,
  updated_at           timestamptz not null default now(),
  constraint site_settings_singleton check (id)
);

insert into public.site_settings (id) values (true)
  on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists gifts_set_updated_at on public.gifts;
create trigger gifts_set_updated_at
  before update on public.gifts
  for each row execute function public.set_updated_at();

drop trigger if exists gift_items_set_updated_at on public.gift_items;
create trigger gift_items_set_updated_at
  before update on public.gift_items
  for each row execute function public.set_updated_at();

drop trigger if exists site_settings_set_updated_at on public.site_settings;
create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();
