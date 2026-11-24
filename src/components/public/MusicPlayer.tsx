import { useEffect, useRef, useState } from 'react'

interface MusicPlayerProps {
  audioUrl: string
  coverUrl: string | null
  title: string | null
}

const SKIP_SECONDS = 10

export default function MusicPlayer({ audioUrl, coverUrl, title }: MusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const onTimeUpdate = () => setCurrentTime(audio.currentTime)
    const onLoadedMetadata = () => setDuration(audio.duration || 0)
    const onEnded = () => setIsPlaying(false)

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('ended', onEnded)
    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('ended', onEnded)
    }
  }, [])

  function togglePlay() {
    const audio = audioRef.current
    if (!audio) return
    if (isPlaying) {
      audio.pause()
      setIsPlaying(false)
    } else {
      void audio.play()
      setIsPlaying(true)
    }
  }

  function skip(seconds: number) {
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = Math.min(Math.max(audio.currentTime + seconds, 0), duration || audio.currentTime + seconds)
  }

  function seekTo(fraction: number) {
    const audio = audioRef.current
    if (!audio || !duration) return
    audio.currentTime = fraction * duration
  }

  const progress = duration > 0 ? currentTime / duration : 0

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-gold-500/20 bg-ink-800/50 p-4">
      <audio ref={audioRef} src={audioUrl} preload="metadata" className="hidden" />

      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl bg-ink-900 shadow-soft sm:h-20 sm:w-20">
        {coverUrl ? (
          <img src={coverUrl} alt={title || 'Portada'} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink-500">
            <NoteIcon />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {title && <p className="mb-1.5 truncate text-sm font-medium text-ink-50">{title}</p>}

        <div className="mb-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => skip(-SKIP_SECONDS)}
            aria-label="Retroceder 10 segundos"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-300 transition-colors hover:bg-ink-700/60 hover:text-gold-300"
          >
            <SkipIcon direction="back" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pausar' : 'Reproducir'}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gold-500 text-ink-950 transition-transform hover:bg-gold-400 active:scale-95"
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>

          <button
            type="button"
            onClick={() => skip(SKIP_SECONDS)}
            aria-label="Adelantar 10 segundos"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-300 transition-colors hover:bg-ink-700/60 hover:text-gold-300"
          >
            <SkipIcon direction="forward" />
          </button>
        </div>

        <input
          type="range"
          aria-label="Progreso de la canción"
          min={0}
          max={1}
          step={0.0001}
          value={Number.isFinite(progress) ? progress : 0}
          onChange={(e) => seekTo(Number(e.target.value))}
          style={{
            background: `linear-gradient(to right, #d9b876 ${progress * 100}%, #48403a ${progress * 100}%)`,
          }}
          className="player-seek block h-1.5 w-full cursor-pointer appearance-none rounded-full"
        />

        <div className="mt-1 flex justify-between text-[11px] text-ink-500">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  )
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 translate-x-0.5">
      <path d="M8 5v14l11-7z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
      <path d="M7 5h4v14H7zM13 5h4v14h-4z" />
    </svg>
  )
}

function SkipIcon({ direction }: { direction: 'back' | 'forward' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-4 w-4 ${direction === 'back' ? 'scale-x-[-1]' : ''}`}
    >
      <path d="M13 5l7 7-7 7" />
      <path d="M4 5l7 7-7 7" />
    </svg>
  )
}

function NoteIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="h-6 w-6">
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}
