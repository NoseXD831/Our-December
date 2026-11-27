import { useEffect, useState } from 'react'

interface CountdownProps {
  unlockAt: string
}

function getParts(unlockAt: string) {
  const diffMs = Math.max(0, new Date(unlockAt).getTime() - Date.now())
  const totalSeconds = Math.floor(diffMs / 1000)
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: diffMs <= 0,
  }
}

/** Live-ticking "faltan X días, Y horas, Z minutos, W segundos" shown while a day is locked. */
export default function Countdown({ unlockAt }: CountdownProps) {
  const [parts, setParts] = useState(() => getParts(unlockAt))

  useEffect(() => {
    setParts(getParts(unlockAt))
    const interval = setInterval(() => setParts(getParts(unlockAt)), 1000)
    return () => clearInterval(interval)
  }, [unlockAt])

  if (parts.done) return null

  const units = [
    { value: parts.days, label: parts.days === 1 ? 'día' : 'días' },
    { value: parts.hours, label: 'horas' },
    { value: parts.minutes, label: 'min' },
    { value: parts.seconds, label: 'seg' },
  ]

  return (
    <div className="mt-1 flex gap-3" aria-live="off">
      {units.map((u) => (
        <div key={u.label} className="flex flex-col items-center">
          <span className="font-display text-2xl tabular-nums text-gold-300">{String(u.value).padStart(2, '0')}</span>
          <span className="text-[10px] uppercase tracking-wide text-ink-500">{u.label}</span>
        </div>
      ))}
    </div>
  )
}
