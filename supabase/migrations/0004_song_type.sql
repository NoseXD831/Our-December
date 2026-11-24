-- ============================================================================
-- 0004_song_type.sql
-- Adds a "song" content block type (cover art + mp3, custom player on the
-- public side) and the cover_path column it needs.
-- ============================================================================

alter table public.gift_items add column if not exists cover_path text;

alter table public.gift_items drop constraint if exists gift_items_type_check;
alter table public.gift_items
  add constraint gift_items_type_check
  check (type in ('text', 'image', 'gif', 'video', 'audio', 'link', 'song'));

-- Recreate get_gift() so it also returns cover_path per item.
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
            'cover_path', gi.cover_path,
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

-- Storage policy for unlocked media already matches on gift_items.media_path;
-- extend it so a song's cover_path is reachable the same way, once unlocked.
drop policy if exists "public read unlocked gift-media" on storage.objects;
create policy "public read unlocked gift-media"
  on storage.objects
  for select
  to anon
  using (
    bucket_id = 'gift-media'
    and exists (
      select 1
      from public.gift_items gi
      join public.gifts g on g.id = gi.gift_id
      where (gi.media_path = storage.objects.name or gi.cover_path = storage.objects.name)
        and g.enabled = true
        and g.unlock_at <= now()
    )
  );
