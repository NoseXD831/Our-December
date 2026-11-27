import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import BackgroundScene from '@/components/public/BackgroundScene'
import WelcomeScreen from '@/components/public/WelcomeScreen'
import DayTile from '@/components/public/DayTile'
import GiftModal from '@/components/public/GiftModal'
import { fetchGiftStatuses } from '@/services/gifts'
import { fetchSiteSettings } from '@/services/settings'
import { getSiteImageSignedUrl } from '@/services/media'
import { defaultUnlockForDay } from '@/lib/timezone'
import { computeGiftStatus } from '@/utils/giftStatus'
import type { GiftMeta, SiteSettings } from '@/types/gift'

const DESKTOP_GRID_WIDTH: Record<NonNullable<SiteSettings['theme']['desktopTileScale']>, number> = {
  normal: 576, // matches the old max-w-xl
  large: 760,
  xlarge: 960,
}

export default function PublicCalendarPage() {
  const [statuses, setStatuses] = useState<GiftMeta[] | null>(null)
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [bgImageUrl, setBgImageUrl] = useState<string | null>(null)
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [error, setError] = useState(false)
  const [entered, setEntered] = useState(false)

  const load = useCallback(async () => {
    try {
      const [giftStatuses, siteSettings] = await Promise.all([fetchGiftStatuses(), fetchSiteSettings()])
      setStatuses(giftStatuses)
      setSettings(siteSettings)

      const bgPath = siteSettings?.theme?.bgImagePath
      if (bgPath) {
        const url = await getSiteImageSignedUrl(bgPath)
        setBgImageUrl(url)
      } else {
        setBgImageUrl(null)
      }
    } catch {
      setError(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const selectedMeta = statuses?.find((s) => s.day_number === selectedDay) ?? null
  // Every day shows a countdown, even one the admin never touched in the panel
  // (no unlock_at saved yet) — fall back to calendar_start_date + day offset.
  const selectedUnlockAt =
    selectedMeta?.unlock_at ??
    (selectedDay !== null && settings ? defaultUnlockForDay(settings.calendar_start_date, selectedDay) : undefined)

  function handleClose() {
    setSelectedDay(null)
    // Statuses may have changed (e.g. a gift just got marked OPENED).
    load()
  }

  const giverName = settings?.theme?.giverName?.trim()
  // The welcome screen greets by name; the calendar page itself keeps its own
  // plain title, so the two screens don't repeat the same line back to back.
  const welcomeHeadline = giverName ? `Tienes un regalo de ${giverName}` : settings?.site_title || 'Nuestro Diciembre'
  const calendarHeadline = settings?.site_title || 'Nuestro Diciembre'
  const gridMaxWidth = DESKTOP_GRID_WIDTH[settings?.theme?.desktopTileScale ?? 'normal']

  return (
    <div className="relative min-h-[100dvh]">
      <BackgroundScene
        bgColor={settings?.theme?.bgColor}
        bgImageUrl={bgImageUrl}
        showDecorations={settings?.theme?.showDecorations ?? true}
      />

      <AnimatePresence mode="wait">
        {!entered ? (
          <WelcomeScreen
            key="welcome"
            headline={welcomeHeadline}
            subtitle={settings?.theme?.welcomeSubtitle || undefined}
            onAccept={() => setEntered(true)}
          />
        ) : (
          <motion.div
            key="calendar"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="relative px-4 pb-16 pt-10 sm:px-6 sm:pt-16"
          >
            <motion.header
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="mx-auto mb-10 max-w-xl text-center sm:mb-14"
            >
              <p className="mb-2 text-xs uppercase tracking-[0.3em] text-bloom-600/80">
                Un calendario, un regalo al día
              </p>
              <h1 className="font-display text-3xl text-ink-900 sm:text-4xl">{calendarHeadline}</h1>
              {settings?.site_subtitle && (
                <p className="mt-3 text-sm text-ink-600 sm:text-base">{settings.site_subtitle}</p>
              )}
              {settings?.intro_text && (
                <p className="mt-2 text-sm text-ink-500 sm:text-base">{settings.intro_text}</p>
              )}
            </motion.header>

            {error && (
              <p className="mx-auto max-w-md text-center text-sm text-ink-400">
                No se pudo cargar el calendario. Intenta recargar la página.
              </p>
            )}

            {!error && !statuses && <GridSkeleton maxWidth={gridMaxWidth} />}

            {statuses && (
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.025 } },
                }}
                style={{ maxWidth: gridMaxWidth }}
                className="mx-auto grid grid-cols-4 gap-3 sm:grid-cols-6 sm:gap-4"
              >
                {statuses.map((meta) => (
                  <motion.div
                    key={meta.day_number}
                    variants={{
                      hidden: { opacity: 0, y: 10 },
                      visible: { opacity: 1, y: 0 },
                    }}
                  >
                    <DayTile
                      dayNumber={meta.day_number}
                      status={computeGiftStatus(meta)}
                      onSelect={setSelectedDay}
                      colors={settings?.theme?.tileColors}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {selectedDay !== null && (
        <GiftModal
          dayNumber={selectedDay}
          unlockAt={selectedUnlockAt}
          isUnconfigured={!selectedMeta?.is_configured}
          onClose={handleClose}
        />
      )}
    </div>
  )
}

function GridSkeleton({ maxWidth }: { maxWidth: number }) {
  return (
    <div
      style={{ maxWidth }}
      className="mx-auto grid grid-cols-4 gap-3 sm:grid-cols-6 sm:gap-4"
      aria-hidden="true"
    >
      {Array.from({ length: 24 }, (_, i) => (
        <div key={i} className="aspect-square animate-pulse rounded-2xl bg-cream-200" />
      ))}
    </div>
  )
}
