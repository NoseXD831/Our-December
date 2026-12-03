import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { setGiftLiked } from '@/services/gifts'

interface LikeButtonProps {
  dayNumber: number
  initialLiked: boolean
}

/**
 * Optional heart reaction shown below an opened gift. Purely decorative and
 * low-pressure: a small caption next to it makes clear it's not required.
 * Persists via set_gift_liked (gated server-side to already-unlocked gifts),
 * so the state survives reloads. Optimistic UI with rollback on failure.
 */
export default function LikeButton({ dayNumber, initialLiked }: LikeButtonProps) {
  const [liked, setLiked] = useState(initialLiked)
  const [burstKey, setBurstKey] = useState(0)
  const [saving, setSaving] = useState(false)

  async function toggle() {
    if (saving) return
    const next = !liked
    setLiked(next)
    if (next) setBurstKey((k) => k + 1)
    setSaving(true)
    try {
      await setGiftLiked(dayNumber, next)
    } catch {
      setLiked(!next)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-1.5 pt-2">
      <motion.button
        type="button"
        onClick={toggle}
        whileTap={{ scale: 0.85 }}
        aria-pressed={liked}
        aria-label={liked ? 'Quitar reacción' : 'Me gustó este regalo'}
        className="relative flex h-14 w-14 items-center justify-center rounded-full"
      >
        <AnimatePresence>
          {burstKey > 0 && liked && (
            <motion.span
              key={burstKey}
              className="pointer-events-none absolute inset-0 flex items-center justify-center text-5xl"
              initial={{ opacity: 0.7, scale: 0.6 }}
              animate={{ opacity: 0, scale: 2.2 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
            >
              ❤
            </motion.span>
          )}
        </AnimatePresence>
        <motion.span
          animate={liked ? { scale: [1, 1.35, 0.9, 1.15, 1] } : { scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className={`select-none text-4xl leading-none transition-colors duration-150 ${
            liked ? 'text-rose-500' : 'text-ink-500'
          }`}
        >
          {liked ? '♥' : '♡'}
        </motion.span>
      </motion.button>
      <p className="text-center text-[11px] italic text-ink-500">No es obligatorio reaccionar amorr jeje</p>
    </div>
  )
}
