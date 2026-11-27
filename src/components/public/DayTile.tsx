import { motion } from 'framer-motion'
import type { GiftStatus } from '@/types/gift'
import { hexToRgba } from '@/lib/color'

interface DayTileProps {
  dayNumber: number
  status: GiftStatus
  onSelect: (dayNumber: number) => void
  /** Custom palette of hex colors to cycle through, from the admin's "Color de las cajas" setting. */
  colors?: string[]
}

// Cycle through a handful of motifs so the grid doesn't feel like 24 identical
// buttons, without requiring every day to be configured differently.
const MOTIFS = ['envelope', 'box', 'card', 'door'] as const

function motifFor(day: number): (typeof MOTIFS)[number] {
  return MOTIFS[day % MOTIFS.length]
}

// A vivid-but-tasteful jewel-tone palette, used when the admin hasn't picked
// custom colors. Every day gets a color, always — locked days just show it a
// bit dimmer than available ones.
export const DEFAULT_TILE_COLORS = ['#7c5cbf', '#4f7cac', '#9c3f8f', '#3f9c8f', '#8b5fbf', '#c69a4e']

function paletteFor(day: number, colors: string[]) {
  const palette = colors.length > 0 ? colors : DEFAULT_TILE_COLORS
  const accent = palette[day % palette.length]
  return { accent, glow: hexToRgba(accent, 0.4) }
}

export default function DayTile({ dayNumber, status, onSelect, colors }: DayTileProps) {
  const isOpened = status === 'OPENED'
  const isLocked = status === 'LOCKED' || status === 'UNCONFIGURED'
  const isAvailable = status === 'AVAILABLE'
  const { accent, glow } = paletteFor(dayNumber, colors ?? DEFAULT_TILE_COLORS)

  if (isOpened) {
    return (
      <motion.button
        type="button"
        onClick={() => onSelect(dayNumber)}
        aria-label={`Día ${dayNumber}, regalo abierto`}
        whileTap={{ scale: 0.95 }}
        whileHover={{ y: -2 }}
        className="flex aspect-square min-h-[64px] items-center justify-center rounded-2xl border border-black/80 bg-black text-[11px] font-semibold uppercase tracking-[0.15em] text-cream-100/80 transition-colors duration-300"
      >
        Abierto
      </motion.button>
    )
  }

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(dayNumber)}
      aria-label={`Día ${dayNumber}${isLocked ? ', aún no disponible' : ', regalo disponible'}`}
      whileTap={{ scale: 0.95 }}
      whileHover={{ y: -3 }}
      style={{
        borderColor: isLocked ? `${accent}aa` : accent,
        backgroundColor: isLocked ? `${accent}b3` : accent,
        color: '#ffffff',
        boxShadow: isAvailable
          ? `0 0 0 2px rgba(255,255,255,0.5), 0 10px 30px -8px ${glow}`
          : '0 4px 14px -6px rgba(0,0,0,0.25)',
      }}
      className="group relative flex aspect-square min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border transition-colors duration-300 ease-out"
    >
      <Motif kind={motifFor(dayNumber)} dim={isLocked} />
      <span className="font-display text-lg leading-none tracking-wide text-white sm:text-xl">{dayNumber}</span>
      {isAvailable && (
        <span className="absolute -top-1.5 -right-1.5 h-2.5 w-2.5 rounded-full bg-white shadow-[0_0_0_3px_rgba(0,0,0,0.25)]" />
      )}
    </motion.button>
  )
}

function Motif({ kind, dim }: { kind: (typeof MOTIFS)[number]; dim: boolean }) {
  const className = `h-5 w-5 sm:h-6 sm:w-6 ${dim ? 'opacity-60' : 'opacity-90'}`
  switch (kind) {
    case 'envelope':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M3.5 6l8.5 6.5L20.5 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'box':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M3 8l9-4 9 4-9 4-9-4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M3 8v9l9 4 9-4V8" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12 12v9" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      )
    case 'card':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.4" />
          <path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )
    case 'door':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" stroke="currentColor" strokeWidth="1.4" />
          <path d="M3 21h18" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="14.5" cy="12" r="0.9" fill="currentColor" />
        </svg>
      )
  }
}
