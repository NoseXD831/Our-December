import { useEffect, useState } from 'react'
import BackgroundScene from '@/components/public/BackgroundScene'
import DayTile from '@/components/public/DayTile'
import GiftContentBlock from '@/components/public/GiftContentBlock'
import { formatGuayaquilDateTime, defaultUnlockForDay } from '@/lib/timezone'
import Countdown from '@/components/public/Countdown'
import { computeGiftStatus } from '@/utils/giftStatus'
import { adminFetchAllGiftsWithItems, type AdminGiftRow } from '@/services/gifts'
import { fetchSiteSettings } from '@/services/settings'
import { getSiteImageSignedUrl } from '@/services/media'
import { useToast } from '@/hooks/useToast'
import type { GiftItem, SiteSettings } from '@/types/gift'

interface Row {
  gift: AdminGiftRow
  items: GiftItem[]
}

/**
 * Shows the calendar exactly as it looks right now to a visitor — same
 * statuses, same locked/available/opened rules — but sourced from the admin's
 * own direct table access (not the public RPCs), so nothing here ever touches
 * mark_gift_opened or activity_log. Looking at this never counts as her
 * opening anything.
 */
export default function PreviewCalendarPage() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const { showError } = useToast()

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function load() {
    try {
      const [giftsWithItems, siteSettings] = await Promise.all([adminFetchAllGiftsWithItems(), fetchSiteSettings()])
      setRows(giftsWithItems)
      setSettings(siteSettings)
      const bgPath = siteSettings?.theme?.bgImagePath
      setBgImageUrl(bgPath ? await getSiteImageSignedUrl(bgPath) : null)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo cargar la vista previa.')
    }
  }

  const byDay = new Map((rows ?? []).map((r) => [r.gift.day_number, r]))
  const selected = selectedDay !== null ? byDay.get(selectedDay) : undefined

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Vista previa</h1>
      <p className="mb-6 max-w-lg text-sm text-ink-400">
        Esto es exactamente lo que ella vería ahora mismo en la web pública. Mirar aquí no cuenta como actividad: no
        se marca ningún regalo como abierto ni queda registro en Actividad.
      </p>

      {!rows ? (
        <p className="text-sm text-ink-400">Cargando…</p>
      ) : (
        <div className="relative overflow-hidden rounded-3xl border border-ink-700">
          <div className="relative min-h-[520px] px-4 py-10 sm:px-8">
            <BackgroundScene
              bgColor={settings?.theme?.bgColor}
              bgImageUrl={bgImageUrl}
              showDecorations={settings?.theme?.showDecorations ?? true}
            />
            <div className="relative mx-auto mb-8 max-w-xl text-center">
              <p className="mb-2 text-xs uppercase tracking-[0.3em] text-bloom-600/80">
                Un calendario, un regalo al día
              </p>
              <h2 className="font-display text-2xl text-ink-900 sm:text-3xl">
                {settings?.site_title || 'Nuestro Diciembre'}
              </h2>
              {settings?.site_subtitle && <p className="mt-2 text-sm text-ink-600">{settings.site_subtitle}</p>}
            </div>

            <div className="relative mx-auto grid max-w-xl grid-cols-4 gap-3 sm:grid-cols-6 sm:gap-4">
              {Array.from({ length: 24 }, (_, i) => i + 1).map((day) => {
                const row = byDay.get(day)
                const isConfigured = Boolean(row && (row.gift.title || row.items.length > 0))
                const status = computeGiftStatus({
                  id: String(day),
                  day_number: day,
                  title: null,
                  enabled: row?.gift.enabled ?? false,
                  unlock_at: row?.gift.unlock_at ?? new Date().toISOString(),
                  is_configured: isConfigured,
                  opened_at: row?.gift.opened_at ?? null,
                })
                return (
                  <DayTile
                    key={day}
                    dayNumber={day}
                    status={status}
                    onSelect={setSelectedDay}
                    colors={settings?.theme?.tileColors}
                  />
                )
              })}
            </div>
          </div>
        </div>
      )}

      {selectedDay !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedDay(null)
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold-500/20 bg-ink-900 p-6 shadow-soft">
            <p className="mb-3 text-xs uppercase tracking-wide text-ink-500">Día {selectedDay} · vista previa</p>

            {!selected || !isUnlocked(selected) ? (
              <PreviewLockedState row={selected} day={selectedDay ?? 1} calendarStartDate={settings?.calendar_start_date} />
            ) : (
              <div className="space-y-4">
                {selected.gift.title && <h3 className="font-display text-xl text-ink-50">{selected.gift.title}</h3>}
                {selected.gift.description && (
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-200">{selected.gift.description}</p>
                )}
                {!(selected.gift.title || selected.gift.description || selected.items.length > 0) ? (
                  <p className="text-sm text-ink-400">Este regalo todavía está preparando su momento.</p>
                ) : (
                  selected.items.length > 0 && (
                    <div className="space-y-4">
                      {selected.items.map((item) => (
                        <GiftContentBlock key={item.id} item={item} />
                      ))}
                    </div>
                  )
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSelectedDay(null)}
              className="mt-6 w-full rounded-full border border-gold-500/40 px-5 py-3 text-sm font-medium text-gold-200 hover:bg-gold-500/10"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function isUnlocked(row: Row): boolean {
  const isConfigured = Boolean(row.gift.title || row.items.length > 0)
  const status = computeGiftStatus({
    id: String(row.gift.day_number),
    day_number: row.gift.day_number,
    title: null,
    enabled: row.gift.enabled,
    unlock_at: row.gift.unlock_at,
    is_configured: isConfigured,
    opened_at: row.gift.opened_at,
  })
  return status === 'AVAILABLE' || status === 'OPENED'
}

function PreviewLockedState({
  row,
  day,
  calendarStartDate,
}: {
  row: Row | undefined
  day: number
  calendarStartDate?: string
}) {
  const isConfigured = Boolean(row && (row.gift.title || row.items.length > 0))
  const unlockAt = row?.gift.unlock_at ?? (calendarStartDate ? defaultUnlockForDay(calendarStartDate, day) : undefined)
  if (!isConfigured) {
    return (
      <div className="space-y-2">
        <p className="text-[17px] leading-relaxed text-ink-100">Este regalo todavía no está amorrr</p>
        {unlockAt && <Countdown unlockAt={unlockAt} />}
      </div>
    )
  }
  return (
    <div className="space-y-2">
      <p className="text-[17px] leading-relaxed text-ink-100">Este regalo no está disponible ahora amorrr</p>
      {unlockAt && (
        <>
          <p className="text-sm text-ink-400">Estará disponible el {formatGuayaquilDateTime(unlockAt)}</p>
          <Countdown unlockAt={unlockAt} />
        </>
      )}
    </div>
  )
}
