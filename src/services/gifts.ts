import { supabase } from '@/lib/supabase'
import type { GiftFull, GiftItem, GiftItemDraft, GiftMeta } from '@/types/gift'

/**
 * Public surface: statuses for all 24 days (metadata only, safe at any time),
 * and a single gift's full content — which Postgres only ever returns once
 * the gift is actually unlocked. See supabase/migrations/0002_rls.sql.
 */
export async function fetchGiftStatuses(): Promise<GiftMeta[]> {
  const { data, error } = await supabase.rpc('get_gift_statuses')
  if (error) throw error
  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: String(row.day_number),
    day_number: row.day_number as number,
    title: null,
    enabled: row.enabled as boolean,
    unlock_at: row.unlock_at as string,
    is_configured: row.is_configured as boolean,
    opened_at: (row.opened_at as string | null) ?? null,
  }))
}

export async function openGift(
  dayNumber: number,
  device?: string | null,
  location?: string | null,
): Promise<GiftFull | null> {
  const { data, error } = await supabase.rpc('mark_gift_opened', {
    p_day_number: dayNumber,
    p_device: device ?? null,
    p_location: location ?? null,
  })
  if (error) throw error
  if (!data) return null
  return normalizeGiftPayload(data)
}

export async function setGiftLiked(dayNumber: number, liked: boolean): Promise<GiftFull | null> {
  const { data, error } = await supabase.rpc('set_gift_liked', {
    p_day_number: dayNumber,
    p_liked: liked,
  })
  if (error) throw error
  if (!data) return null
  return normalizeGiftPayload(data)
}

function normalizeGiftPayload(payload: Record<string, unknown>): GiftFull {
  const items = (payload.items as Record<string, unknown>[] | null) ?? []
  return {
    id: String(payload.day_number),
    day_number: payload.day_number as number,
    title: (payload.title as string | null) ?? null,
    description: (payload.description as string | null) ?? null,
    enabled: true,
    unlock_at: payload.unlock_at as string,
    is_configured: true,
    opened_at: (payload.opened_at as string | null) ?? null,
    liked: Boolean(payload.liked),
    created_at: '',
    updated_at: '',
    items: items.map((it) => ({
      id: it.id as string,
      gift_id: '',
      type: it.type as GiftItem['type'],
      content: (it.content as string | null) ?? null,
      media_path: (it.media_path as string | null) ?? null,
      cover_path: (it.cover_path as string | null) ?? null,
      sort_order: it.sort_order as number,
      created_at: '',
      updated_at: '',
    })),
  }
}

export async function getMediaSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from('gift-media').createSignedUrl(path, 60 * 30)
  if (error) return null
  return data?.signedUrl ?? null
}

// ---------------------------------------------------------------------------
// Admin surface: direct table access (authenticated only, governed by RLS).
// ---------------------------------------------------------------------------

export interface AdminGiftRow {
  id: string
  day_number: number
  title: string | null
  description: string | null
  unlock_at: string
  enabled: boolean
  opened_at: string | null
  created_at: string
  updated_at: string
}

export async function adminFetchAllGifts(): Promise<AdminGiftRow[]> {
  const { data, error } = await supabase.from('gifts').select('*').order('day_number', { ascending: true })
  if (error) throw error
  return data ?? []
}

/** Admin-only: every gift + its items, grouped by day. Used for the "preview as her" page and the backup export. */
export async function adminFetchAllGiftsWithItems(): Promise<Array<{ gift: AdminGiftRow; items: GiftItem[] }>> {
  const gifts = await adminFetchAllGifts()
  if (gifts.length === 0) return []

  const { data: allItems, error } = await supabase
    .from('gift_items')
    .select('*')
    .in(
      'gift_id',
      gifts.map((g) => g.id),
    )
    .order('sort_order', { ascending: true })
  if (error) throw error

  const itemsByGift = new Map<string, GiftItem[]>()
  for (const item of allItems ?? []) {
    const list = itemsByGift.get(item.gift_id) ?? []
    list.push(item)
    itemsByGift.set(item.gift_id, list)
  }

  return gifts.map((gift) => ({ gift, items: itemsByGift.get(gift.id) ?? [] }))
}

export async function adminFetchGiftWithItems(
  dayNumber: number,
): Promise<{ gift: AdminGiftRow | null; items: GiftItem[] }> {
  const { data: gift, error: giftError } = await supabase
    .from('gifts')
    .select('*')
    .eq('day_number', dayNumber)
    .maybeSingle()
  if (giftError) throw giftError

  if (!gift) return { gift: null, items: [] }

  const { data: items, error: itemsError } = await supabase
    .from('gift_items')
    .select('*')
    .eq('gift_id', gift.id)
    .order('sort_order', { ascending: true })
  if (itemsError) throw itemsError

  return { gift, items: items ?? [] }
}

export interface GiftUpsertInput {
  day_number: number
  title: string
  description: string
  unlock_at: string // UTC ISO
  enabled: boolean
}

export async function adminUpsertGift(input: GiftUpsertInput): Promise<AdminGiftRow> {
  const { data, error } = await supabase
    .from('gifts')
    .upsert(
      {
        day_number: input.day_number,
        title: input.title || null,
        description: input.description || null,
        unlock_at: input.unlock_at,
        enabled: input.enabled,
      },
      { onConflict: 'day_number' },
    )
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function adminDeleteGift(giftId: string): Promise<void> {
  const { error } = await supabase.from('gifts').delete().eq('id', giftId)
  if (error) throw error
}

export async function adminReplaceGiftItems(giftId: string, items: GiftItemDraft[]): Promise<void> {
  const { error: deleteError } = await supabase.from('gift_items').delete().eq('gift_id', giftId)
  if (deleteError) throw deleteError

  if (items.length === 0) return

  const rows = items.map((item, index) => ({
    gift_id: giftId,
    type: item.type,
    content: item.content || null,
    media_path: item.media_path,
    cover_path: item.cover_path,
    sort_order: index,
  }))

  const { error: insertError } = await supabase.from('gift_items').insert(rows)
  if (insertError) throw insertError
}
