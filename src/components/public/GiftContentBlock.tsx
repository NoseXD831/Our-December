import { useEffect, useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { GiftItem } from '@/types/gift'
import { getMediaSignedUrl } from '@/services/gifts'
import MusicPlayer from './MusicPlayer'

export default function GiftContentBlock({ item }: { item: GiftItem }) {
  const [url, setUrl] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const needsMedia = item.type !== 'text' && item.type !== 'link'

  useEffect(() => {
    let active = true

    if (needsMedia && item.media_path) {
      getMediaSignedUrl(item.media_path).then((signed) => {
        if (!active) return
        if (signed) setUrl(signed)
        else setFailed(true)
      })
    }

    if (item.type === 'song' && item.cover_path) {
      getMediaSignedUrl(item.cover_path).then((signed) => {
        if (active && signed) setCoverUrl(signed)
      })
    }

    return () => {
      active = false
    }
  }, [needsMedia, item.media_path, item.type, item.cover_path])

  switch (item.type) {
    case 'text':
      return item.content ? (
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-100">{item.content}</p>
      ) : null

    case 'link':
      return item.content ? (
        <a
          href={item.content}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 text-[15px] font-medium text-gold-300 underline decoration-gold-500/50 underline-offset-4 hover:text-gold-200"
        >
          {item.content}
        </a>
      ) : null

    case 'image':
    case 'gif':
      return (
        <MediaFrame loading={!url && !failed} failed={failed}>
          {url && (
            <img
              src={url}
              alt={item.content || 'Imagen del regalo'}
              loading="lazy"
              className="max-h-[70vh] w-full rounded-xl object-contain"
            />
          )}
        </MediaFrame>
      )

    case 'video':
      return (
        <MediaFrame loading={!url && !failed} failed={failed}>
          {url && (
            <video
              src={url}
              controls
              preload="none"
              playsInline
              className="w-full rounded-xl"
              aria-label={item.content || 'Video del regalo'}
            />
          )}
        </MediaFrame>
      )

    case 'audio':
      return (
        <MediaFrame loading={!url && !failed} failed={failed}>
          {url && (
            <audio src={url} controls preload="none" className="w-full" aria-label={item.content || 'Audio del regalo'} />
          )}
        </MediaFrame>
      )

    case 'song':
      return (
        <MediaFrame loading={!url && !failed} failed={failed}>
          {url && <MusicPlayer audioUrl={url} coverUrl={coverUrl} title={item.content} />}
        </MediaFrame>
      )

    case 'letter':
      return (
        <div className="space-y-3">
          {item.content && <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink-100">{item.content}</p>}

          <AnimatePresence mode="wait">
            {!letterOpen ? (
              <motion.button
                key="closed"
                type="button"
                onClick={() => setLetterOpen(true)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="group relative flex w-full flex-col items-center gap-3 overflow-hidden rounded-2xl border border-gold-500/40 bg-gradient-to-b from-ink-800 to-ink-900 px-5 py-10 text-gold-200 shadow-[0_0_0_1px_rgba(201,164,92,0.1),0_14px_40px_-14px_rgba(0,0,0,0.6)] transition-colors hover:border-gold-400/70"
              >
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(201,164,92,0.12),_transparent_60%)]" />

                {/* Envelope body with a flap and a wax seal, rather than a plain outline icon */}
                <svg viewBox="0 0 100 70" fill="none" className="h-16 w-24 drop-shadow-sm" aria-hidden="true">
                  <rect x="3" y="3" width="94" height="64" rx="6" fill="#2a2420" stroke="#d9b876" strokeWidth="1.5" />
                  <path
                    d="M4 6 L50 42 L96 6"
                    stroke="#d9b876"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                    fill="rgba(201,164,92,0.08)"
                  />
                  <circle cx="50" cy="38" r="11" fill="#a2563f" stroke="#e9d5a8" strokeWidth="1" />
                  <path
                    d="M45 38a5 5 0 0 1 10 0a5 5 0 0 1 -10 0z"
                    stroke="#e9d5a8"
                    strokeWidth="0.8"
                    fill="none"
                    opacity="0.8"
                  />
                </svg>

                <span className="font-display text-lg tracking-wide text-gold-200">Toca para abrir la carta</span>
                <span className="text-xs uppercase tracking-[0.25em] text-gold-400/70 transition-transform group-hover:translate-y-0.5">
                  ✦
                </span>
              </motion.button>
            ) : (
              <motion.div
                key="open"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
              >
                <MediaFrame loading={!url && !failed} failed={failed}>
                  {url && (
                    <img
                      src={url}
                      alt={item.content || 'Carta'}
                      loading="lazy"
                      className="max-h-[70vh] w-full rounded-xl object-contain"
                    />
                  )}
                </MediaFrame>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )

    default:
      return null
  }
}

function MediaFrame({
  loading,
  failed,
  children,
}: {
  loading: boolean
  failed: boolean
  children: ReactNode
}) {
  if (failed) {
    return (
      <div className="flex h-24 items-center justify-center rounded-xl border border-ink-700/60 bg-ink-800/40 text-sm text-ink-400">
        No se pudo cargar este contenido.
      </div>
    )
  }
  if (loading) {
    return <div className="h-40 w-full animate-pulse rounded-xl bg-ink-800/60" aria-hidden="true" />
  }
  return <>{children}</>
}
