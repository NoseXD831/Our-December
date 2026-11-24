import { useEffect, useState, type ReactNode } from 'react'
import type { GiftItem } from '@/types/gift'
import { getMediaSignedUrl } from '@/services/gifts'
import MusicPlayer from './MusicPlayer'

export default function GiftContentBlock({ item }: { item: GiftItem }) {
  const [url, setUrl] = useState<string | null>(null)
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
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
