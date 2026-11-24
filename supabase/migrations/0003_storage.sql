-- ============================================================================
-- 0003_storage.sql
-- Storage bucket + policies for gift media.
--
-- The bucket is PRIVATE. Admin (authenticated) has full access for
-- uploading/managing files. Public (anon) can only read an object if it is
-- actually referenced by an item belonging to a gift that is enabled and
-- already unlocked — this is re-checked by Postgres on every request, so a
-- guessed or leaked storage path for a future gift's media still 403s.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gift-media',
  'gift-media',
  false,
  26214400, -- 25 MB
  array[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif',
    'video/mp4', 'video/webm',
    'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin manage gift-media" on storage.objects;
create policy "admin manage gift-media"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'gift-media')
  with check (bucket_id = 'gift-media');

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
      where gi.media_path = storage.objects.name
        and g.enabled = true
        and g.unlock_at <= now()
    )
  );
