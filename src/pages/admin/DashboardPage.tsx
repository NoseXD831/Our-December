import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { adminFetchAllGifts, type AdminGiftRow } from '@/services/gifts'
import { formatGuayaquilDateTime } from '@/lib/timezone'
import type { GiftStatus } from '@/types/gift'
import { computeGiftStatus } from '@/utils/giftStatus'
import { useToast } from '@/hooks/useToast'

const ADMIN_ROUTE = (import.meta.env.VITE_ADMIN_ROUTE || '').replace(/^\/+|\/+$/g, '')

const STATUS_LABEL: Record<GiftStatus, string> = {
  UNCONFIGURED: 'Sin configurar',
  LOCKED: 'Bloqueado',
  AVAILABLE: 'Disponible',
  OPENED: 'Abierto',
}

const STATUS_STYLE: Record<GiftStatus, string> = {
  UNCONFIGURED: 'text-ink-500 bg-ink-800',
  LOCKED: 'text-amber-300 bg-amber-900/30',
  AVAILABLE: 'text-emerald-300 bg-emerald-900/30',
  OPENED: 'text-gold-300 bg-gold-900/20',
}

export default function DashboardPage() {
  const [gifts, setGifts] = useState<AdminGiftRow[]>([])
  const [configuredSet, setConfiguredSet] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const { showError } = useToast()

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function load() {
    setLoading(true)
    try {
      const rows = await adminFetchAllGifts()
      setGifts(rows)

      const giftIds = rows.map((g) => g.id)
      if (giftIds.length > 0) {
        const { data } = await supabase.from('gift_items').select('gift_id').in('gift_id', giftIds)
        setConfiguredSet(new Set((data ?? []).map((r) => r.gift_id as string)))
      } else {
        setConfiguredSet(new Set())
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo cargar el dashboard.')
    } finally {
      setLoading(false)
    }
  }

  const byDay = new Map(gifts.map((g) => [g.day_number, g]))

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Días del calendario</h1>
      <p className="mb-6 text-sm text-ink-400">24 días. Toca uno para crear o editar su regalo.</p>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-ink-800" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {Array.from({ length: 24 }, (_, i) => i + 1).map((day) => {
            const gift = byDay.get(day)
            const isConfigured = Boolean(gift && (gift.title || configuredSet.has(gift.id)))
            const status = computeGiftStatus({
              id: String(day),
              day_number: day,
              title: null,
              enabled: gift?.enabled ?? false,
              unlock_at: gift?.unlock_at ?? new Date().toISOString(),
              is_configured: isConfigured,
              opened_at: gift?.opened_at ?? null,
            })

            return (
              <Link
                key={day}
                to={`/${ADMIN_ROUTE}/regalos/${day}`}
                className="flex flex-col gap-2 rounded-xl border border-ink-700 bg-ink-800/50 p-3 transition-colors hover:border-gold-500/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-lg text-ink-50">Día {day}</span>
                </div>
                <span className={`w-fit rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[status]}`}>
                  {STATUS_LABEL[status]}
                </span>
                {gift && (
                  <span className="truncate text-xs text-ink-500">{formatGuayaquilDateTime(gift.unlock_at)}</span>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
