import type { GiftMeta, GiftStatus } from '@/types/gift'
import { isPastUnlock } from '@/lib/timezone'

export function computeGiftStatus(meta: GiftMeta, nowIso: string = new Date().toISOString()): GiftStatus {
  if (!meta.is_configured) return 'UNCONFIGURED'
  if (!meta.enabled || !isPastUnlock(meta.unlock_at, nowIso)) return 'LOCKED'
  if (meta.opened_at) return 'OPENED'
  return 'AVAILABLE'
}
