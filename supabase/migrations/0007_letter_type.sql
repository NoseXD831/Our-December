-- ============================================================================
-- 0007_letter_type.sql
-- Allows the "letter" content-block type (closed envelope that reveals a
-- photo when tapped). Without this, saving a "letter" item fails silently
-- against the old check constraint.
-- ============================================================================

alter table public.gift_items drop constraint if exists gift_items_type_check;

alter table public.gift_items
  add constraint gift_items_type_check
  check (type in ('text', 'image', 'gif', 'video', 'audio', 'link', 'song', 'letter'));
