import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { GiftFull } from '@/types/gift'
import { formatGuayaquilDateTime, getCountdownLabel } from '@/lib/timezone'
import { openGift } from '@/services/gifts'
import { getDeviceLabel, getApproxLocation } from '@/lib/deviceInfo'
import GiftContentBlock from './GiftContentBlock'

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
        className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/70 backdrop-blur-sm sm:items-center sm:p-4"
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
          initial={{ opacity: 0, y: 28, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.98 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-gold-500/20 bg-ink-900 p-6 shadow-soft sm:rounded-3xl sm:p-8"
        >
          <header className="mb-4 flex items-start justify-between gap-3">
            <h2 id="gift-modal-title" className="font-display text-2xl text-gold-200">
              Día {dayNumber}
            </h2>
          </header>

          {state === 'loading' && <LoadingState />}

          {state === 'error' && (
            <p className="text-sm text-ink-300">
              Hubo un problema al cargar este regalo. Intenta de nuevo en un momento.
            </p>
          )}

          {state === 'locked' && (
            <LockedState isUnconfigured={isUnconfigured} unlockAt={isUnconfigured ? undefined : unlockAt} />
          )}

          {state === 'ready' && gift && <ReadyState gift={gift} />}

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="mt-6 w-full rounded-full border border-gold-500/40 bg-transparent px-5 py-3 text-sm font-medium tracking-wide text-gold-200 transition-colors hover:bg-gold-500/10 active:scale-[0.98]"
          >
            Volver
          </button>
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
  if (isUnconfigured) {
    return (
      <p className="text-[17px] leading-relaxed text-ink-100" aria-live="polite">
        Este regalo todavía no está amorrr
      </p>
    )
  }
  return (
    <div className="space-y-2" aria-live="polite">
      <p className="text-[17px] leading-relaxed text-ink-100">Este regalo no está disponible ahora amorrr</p>
      {unlockAt && (
        <>
          <p className="text-sm text-ink-400">Estará disponible el {formatGuayaquilDateTime(unlockAt)}</p>
          {getCountdownLabel(unlockAt) && (
            <p className="text-sm font-medium text-gold-300">{getCountdownLabel(unlockAt)}</p>
          )}
        </>
      )}
    </div>
  )
}

function ReadyState({ gift }: { gift: GiftFull }) {
  return (
    <div className="space-y-4">
      {gift.title && <h3 className="font-display text-xl text-ink-50">{gift.title}</h3>}
      {gift.description && <p className="text-[15px] leading-relaxed text-ink-200">{gift.description}</p>}
      {gift.items.length === 0 ? (
        <p className="text-sm text-ink-400">Este regalo todavía está preparando su momento.</p>
      ) : (
        <div className="space-y-4">
          {gift.items.map((item) => (
            <GiftContentBlock key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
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
