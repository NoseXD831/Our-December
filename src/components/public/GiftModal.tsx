import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { GiftFull } from '@/types/gift'
import { formatGuayaquilDateTime } from '@/lib/timezone'
import { openGift } from '@/services/gifts'
import { getDeviceLabel, getApproxLocation } from '@/lib/deviceInfo'
import GiftContentBlock from './GiftContentBlock'
import Countdown from './Countdown'
import LikeButton from './LikeButton'
import Day7Game from './Day7Game'

interface GiftModalProps {
  dayNumber: number
  /** unlock_at of the day, only used to optionally show "estará disponible el...". */
  unlockAt?: string
  /** true when the admin hasn't configured anything for this day yet. */
  isUnconfigured: boolean
  onClose: () => void
}

type LoadState = 'loading' | 'locked' | 'ready' | 'error'

export default function GiftModal({ dayNumber, unlockAt, isUnconfigured, onClose }: GiftModalProps) {
  const [state, setState] = useState<LoadState>('loading')
  const [gift, setGift] = useState<GiftFull | null>(null)
  const [isLetterExpanded, setIsLetterExpanded] = useState(false)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let active = true
    setState('loading')
    const device = getDeviceLabel()
    getApproxLocation()
      .catch(() => null)
      .then((location) => openGift(dayNumber, device, location))
      .then((result) => {
        if (!active) return
        if (result) {
          setGift(result)
          setState('ready')
        } else {
          setState('locked')
        }
      })
      .catch(() => {
        if (active) setState('error')
      })
    return () => {
      active = false
    }
  }, [dayNumber])

  useEffect(() => {
    closeButtonRef.current?.focus()

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') trapFocus(e, dialogRef.current)
    }
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/70 backdrop-blur-sm sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gift-modal-title"
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={
            isLetterExpanded
              ? 'relative flex h-[100dvh] w-full flex-col overflow-hidden border border-gold-500/20 bg-ink-900 shadow-soft sm:h-[88vh] sm:max-w-lg sm:rounded-3xl'
              : 'relative flex h-[100dvh] w-full flex-col overflow-y-auto border border-gold-500/20 bg-ink-900 p-6 shadow-soft sm:h-auto sm:max-h-[88vh] sm:max-w-lg sm:rounded-3xl sm:p-8'
          }
        >
          {!isLetterExpanded && (
            <header className="mb-4 flex items-start justify-between gap-3">
              <h2 id="gift-modal-title" className="font-display text-2xl text-gold-200">
                Día {dayNumber}
              </h2>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Cerrar"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold-500/30 text-gold-200 transition-colors hover:bg-gold-500/10 active:scale-95"
              >
                ✕
              </button>
            </header>
          )}

          <div className={isLetterExpanded ? 'relative flex-1' : 'flex-1'}>
            {state === 'loading' && <LoadingState />}

            {state === 'error' && (
              <p className="text-sm text-ink-300">
                Hubo un problema al cargar este regalo. Intenta de nuevo en un momento.
              </p>
            )}

            {state === 'locked' && <LockedState isUnconfigured={isUnconfigured} unlockAt={unlockAt} />}

            {state === 'ready' && gift && (
              <ReadyState gift={gift} dayNumber={dayNumber} onLetterExpandedChange={setIsLetterExpanded} />
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

function LoadingState() {
  return (
    <div className="space-y-3" aria-live="polite" aria-busy="true">
      <div className="h-4 w-2/3 animate-pulse rounded bg-ink-800" />
      <div className="h-32 w-full animate-pulse rounded-xl bg-ink-800" />
    </div>
  )
}

function LockedState({ isUnconfigured, unlockAt }: { isUnconfigured: boolean; unlockAt?: string }) {
  return (
    <div className="space-y-2" aria-live="polite">
      <p className="text-[17px] leading-relaxed text-ink-100">
        {isUnconfigured ? 'Este regalo todavía no está amorrr' : 'Este regalo no está disponible ahora amorrr'}
      </p>
      {unlockAt && (
        <>
          <p className="text-sm text-ink-400">Estará disponible el {formatGuayaquilDateTime(unlockAt)}</p>
          <Countdown unlockAt={unlockAt} />
        </>
      )}
    </div>
  )
}

function ReadyState({
  gift,
  dayNumber,
  onLetterExpandedChange,
}: {
  gift: GiftFull
  dayNumber: number
  onLetterExpandedChange: (expanded: boolean) => void
}) {
  const hasAnyContent = Boolean(gift.title || gift.description || gift.items.length > 0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const expandedItem = gift.items.find((it) => it.id === expandedId)

  // Day 7 is a mini-game instead of the usual title/description/items —
  // everything else about the gift (unlock logic, the modal's own close X)
  // stays exactly as it is for every other day.
  if (dayNumber === 7) {
    return <Day7Game />
  }

  // While a letter is fully open, it takes over the whole view: no title,
  // description, other items, like button, or even the modal's own header —
  // just the letter, full-bleed, until the back arrow sends expanded=false.
  return (
    <AnimatePresence mode="wait">
      {expandedItem ? (
        <motion.div
          key="expanded"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className="absolute inset-0"
        >
          <GiftContentBlock
            item={expandedItem}
            isExpanded
            onExpandedChange={(expanded) => {
              onLetterExpandedChange(expanded)
              if (!expanded) setExpandedId(null)
            }}
          />
        </motion.div>
      ) : (
        <motion.div
          key="list"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: 'easeInOut' }}
          className="space-y-4"
        >
          {gift.title && <h3 className="font-display text-xl text-ink-50">{gift.title}</h3>}
          {gift.description && (
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-200">{gift.description}</p>
          )}
          {!hasAnyContent ? (
            <p className="text-sm text-ink-400">Este regalo todavía está preparando su momento.</p>
          ) : (
            gift.items.length > 0 && (
              <div className="space-y-4">
                {gift.items.map((item) => (
                  <GiftContentBlock
                    key={item.id}
                    item={item}
                    isExpanded={false}
                    onExpandedChange={(expanded) => {
                      if (expanded) {
                        setExpandedId(item.id)
                        onLetterExpandedChange(true)
                      }
                    }}
                  />
                ))}
              </div>
            )
          )}
          <LikeButton dayNumber={dayNumber} initialLiked={gift.liked} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function trapFocus(e: KeyboardEvent, container: HTMLElement | null) {
  if (!container) return
  const focusables = container.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
  )
  if (focusables.length === 0) return
  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first.focus()
  }
}
