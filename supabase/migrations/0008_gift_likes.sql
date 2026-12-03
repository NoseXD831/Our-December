-- ============================================================================
-- 0008_gift_likes.sql
-- Adds an optional "liked" heart reaction per gift. Can only be toggled on a
-- gift that is already unlocked, and persists in the gifts table so it
-- survives reloads.
-- ============================================================================

alter table public.gifts add column if not exists liked boolean not null default false;

-- Recreate get_gift() so it also returns liked.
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
    'liked', v_gift.liked,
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

-- Toggle the heart reaction. Only allowed on a gift that is already unlocked,
-- same gate as mark_gift_opened, so a reaction can never leak whether a
-- future/locked day exists or reveal anything about it.
create or replace function public.set_gift_liked(p_day_number integer, p_liked boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.gifts
  set liked = p_liked
  where day_number = p_day_number
    and enabled = true
    and unlock_at <= now();

  return public.get_gift(p_day_number);
end;
$$;

grant execute on function public.set_gift_liked(integer, boolean) to anon, authenticated;
