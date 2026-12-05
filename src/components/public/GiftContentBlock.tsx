import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { GiftItem } from '@/types/gift'
import { getMediaSignedUrl } from '@/services/gifts'
import MusicPlayer from './MusicPlayer'

interface GiftContentBlockProps {
  item: GiftItem
  /** Only meaningful for type "letter": true once the letter has fully opened into its own full reading view. */
  isExpanded?: boolean
  /** Only meaningful for type "letter": called with true once the open animation finishes, and with false when the back arrow is pressed. */
  onExpandedChange?: (expanded: boolean) => void
}

export default function GiftContentBlock({ item, isExpanded, onExpandedChange }: GiftContentBlockProps) {
  const [url, setUrl] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [stage, setStage] = useState<'closed' | 'opening'>('closed')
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
      if (isExpanded) {
        return (
          <motion.div
            key="letter-reading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeInOut' }}
            className="relative"
          >
            <motion.button
              type="button"
              onClick={() => onExpandedChange?.(false)}
              aria-label="Volver"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.92 }}
              className="absolute left-0 top-0 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-gold-500/30 bg-ink-900/80 text-gold-200 backdrop-blur-sm transition-colors hover:bg-gold-500/10"
            >
              ←
            </motion.button>

            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
              className="mx-auto flex max-h-[72vh] max-w-md flex-col items-center overflow-y-auto pt-14"
            >
              {item.content && (
                <p className="mb-4 whitespace-pre-wrap text-center text-[15px] leading-relaxed text-ink-100">
                  {item.content}
                </p>
              )}
              <MediaFrame loading={!url && !failed} failed={failed}>
                {url && (
                  <img
                    src={url}
                    alt={item.content || 'Carta'}
                    loading="lazy"
                    className="max-h-[60vh] w-full rounded-xl object-contain shadow-[0_18px_50px_-20px_rgba(0,0,0,0.7)]"
                  />
                )}
              </MediaFrame>
            </motion.div>
          </motion.div>
        )
      }

      return (
        <div className="flex justify-center py-2">
          <motion.button
            type="button"
            onClick={() => {
              if (stage !== 'closed') return
              setStage('opening')
              window.setTimeout(() => onExpandedChange?.(true), 950)
            }}
            disabled={stage === 'opening'}
            aria-label="Toca para abrir la carta"
            animate={stage === 'closed' ? { y: [0, -4, 0] } : { y: 0 }}
            transition={
              stage === 'closed'
                ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
                : { duration: 0.3 }
            }
            whileHover={stage === 'closed' ? { y: -2 } : undefined}
            whileTap={stage === 'closed' ? { scale: 0.97 } : undefined}
            className="relative h-28 w-40"
            style={{ perspective: 600 }}
          >
            {/* Envelope body */}
            <div className="absolute inset-0 overflow-hidden rounded-xl border border-gold-500/40 bg-gradient-to-b from-ink-800 to-ink-900 shadow-[0_0_0_1px_rgba(201,164,92,0.1),0_14px_40px_-14px_rgba(0,0,0,0.6)]">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(201,164,92,0.12),_transparent_60%)]" />
              {/* Envelope pocket "V" seam, sits below the flap */}
              <svg viewBox="0 0 100 60" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <path d="M4 10 L50 44 L96 10" stroke="#d9b876" strokeWidth="1.2" fill="none" opacity="0.5" />
              </svg>
            </div>

            {/* Letter, slides up and out of the envelope on open */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={
                stage === 'opening'
                  ? { opacity: 1, y: -58, scale: 1.08 }
                  : { opacity: 0, y: 6, scale: 1 }
              }
              transition={{ duration: 0.65, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-x-3 top-2 flex h-20 flex-col gap-1.5 rounded-sm bg-[#f3e4c4] p-3 shadow-md"
            >
              <div className="h-1 w-3/4 rounded-full bg-ink-800/20" />
              <div className="h-1 w-full rounded-full bg-ink-800/15" />
              <div className="h-1 w-2/3 rounded-full bg-ink-800/15" />
            </motion.div>

            {/* Flap, opens upward revealing the letter beneath */}
            <motion.div
              className="absolute inset-x-0 top-0 h-[42px] origin-top"
              style={{ transformStyle: 'preserve-3d' }}
              initial={{ rotateX: 0 }}
              animate={{ rotateX: stage === 'opening' ? -150 : 0 }}
              transition={{ duration: 0.5, ease: 'easeInOut' }}
            >
              <svg viewBox="0 0 100 42" className="h-full w-full drop-shadow-sm" aria-hidden="true">
                <path
                  d="M3 3 L50 36 L97 3 L97 3 Q97 3 97 3 L3 3 Z"
                  fill="#2a2420"
                  stroke="#d9b876"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <circle cx="50" cy="20" r="10" fill="#a2563f" stroke="#e9d5a8" strokeWidth="1" />
                <path
                  d="M45 20a5 5 0 0 1 10 0a5 5 0 0 1 -10 0z"
                  stroke="#e9d5a8"
                  strokeWidth="0.8"
                  fill="none"
                  opacity="0.8"
                />
              </svg>
            </motion.div>
          </motion.button>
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
