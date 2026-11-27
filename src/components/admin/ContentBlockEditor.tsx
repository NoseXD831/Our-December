import { useRef, useState, type ReactNode } from 'react'
import type { GiftItemDraft, GiftItemType } from '@/types/gift'
import { uploadGiftMedia, deleteGiftMedia, validateFile } from '@/services/media'

interface Props {
  dayNumber: number
  items: GiftItemDraft[]
  onChange: (items: GiftItemDraft[]) => void
}

const TYPE_LABEL: Record<GiftItemType, string> = {
  text: 'Texto',
  image: 'Imagen',
  gif: 'GIF',
  video: 'Video',
  audio: 'Audio',
  link: 'Enlace',
  song: 'Canción',
  letter: 'Carta',
}

const MEDIA_TYPES: GiftItemType[] = ['image', 'gif', 'video', 'audio']
const IMAGE_LIKE_TYPES: GiftItemType[] = ['image', 'gif', 'letter']

export default function ContentBlockEditor({ dayNumber, items, onChange }: Props) {
  function addBlock(type: GiftItemType) {
    onChange([...items, { type, content: '', media_path: null, cover_path: null, sort_order: items.length }])
  }

  function updateBlock(index: number, patch: Partial<GiftItemDraft>) {
    const next = items.slice()
    next[index] = { ...next[index], ...patch }
    onChange(next)
  }

  function removeBlock(index: number) {
    const removed = items[index]
    if (removed.media_path) void deleteGiftMedia(removed.media_path).catch(() => {})
    if (removed.cover_path) void deleteGiftMedia(removed.cover_path).catch(() => {})
    onChange(items.filter((_, i) => i !== index))
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const next = items.slice()
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(Object.keys(TYPE_LABEL) as GiftItemType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => addBlock(type)}
            className="rounded-full border border-ink-600 px-3 py-1.5 text-xs font-medium text-ink-200 hover:border-gold-500/50 hover:text-gold-300"
          >
            + {TYPE_LABEL[type]}
          </button>
        ))}
      </div>

      {items.length === 0 && (
        <p className="rounded-lg border border-dashed border-ink-700 p-4 text-center text-sm text-ink-500">
          Aún no hay bloques de contenido.
        </p>
      )}

      <div className="space-y-3">
        {items.map((item, index) => (
          <BlockRow
            key={index}
            dayNumber={dayNumber}
            index={index}
            total={items.length}
            item={item}
            onUpdate={(patch) => updateBlock(index, patch)}
            onRemove={() => removeBlock(index)}
            onMove={(dir) => move(index, dir)}
          />
        ))}
      </div>
    </div>
  )
}

function BlockRow({
  dayNumber,
  index,
  total,
  item,
  onUpdate,
  onRemove,
  onMove,
}: {
  dayNumber: number
  index: number
  total: number
  item: GiftItemDraft
  onUpdate: (patch: Partial<GiftItemDraft>) => void
  onRemove: () => void
  onMove: (direction: -1 | 1) => void
}) {
  const isMedia = MEDIA_TYPES.includes(item.type)
  const isSong = item.type === 'song'

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-800/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-gold-400">{TYPE_LABEL[item.type]}</span>
        <div className="flex items-center gap-1">
          <IconButton label="Subir" disabled={index === 0} onClick={() => onMove(-1)}>
            ↑
          </IconButton>
          <IconButton label="Bajar" disabled={index === total - 1} onClick={() => onMove(1)}>
            ↓
          </IconButton>
          <IconButton label="Eliminar" onClick={onRemove} danger>
            ✕
          </IconButton>
        </div>
      </div>

      {item.type === 'text' && (
        <textarea
          value={item.content}
          onChange={(e) => onUpdate({ content: e.target.value })}
          placeholder="Texto del bloque"
          rows={3}
          className="w-full resize-y rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
        />
      )}

      {item.type === 'link' && (
        <input
          type="url"
          value={item.content}
          onChange={(e) => onUpdate({ content: e.target.value })}
          placeholder="https://..."
          className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
        />
      )}

      {item.type === 'letter' && (
        <div className="space-y-2">
          <input
            type="text"
            value={item.content}
            onChange={(e) => onUpdate({ content: e.target.value })}
            placeholder='Texto que ve antes de abrir la carta (ej. "Léeme cuando tengas tiempo")'
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
          <p className="text-xs text-ink-500">
            Ella verá ese texto con un botón de carta debajo. Al tocarlo se abre y aparece la foto que subas aquí.
          </p>
          <FileUploadField
            dayNumber={dayNumber}
            accept="image/*"
            currentPath={item.media_path}
            onUploaded={(path) => onUpdate({ media_path: path })}
          />
        </div>
      )}

      {isMedia && (
        <MediaFields
          dayNumber={dayNumber}
          content={item.content}
          mediaPath={item.media_path}
          accept={
            IMAGE_LIKE_TYPES.includes(item.type) ? 'image/*' : item.type === 'video' ? 'video/*' : 'audio/*'
          }
          onContentChange={(content) => onUpdate({ content })}
          onMediaUploaded={(path) => onUpdate({ media_path: path })}
        />
      )}

      {isSong && (
        <div className="space-y-3">
          <input
            type="text"
            value={item.content}
            onChange={(e) => onUpdate({ content: e.target.value })}
            placeholder="Título de la canción (opcional)"
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />

          <div>
            <p className="mb-1 text-xs font-medium text-ink-400">Portada (imagen)</p>
            <FileUploadField
              dayNumber={dayNumber}
              accept="image/*"
              currentPath={item.cover_path}
              onUploaded={(path) => onUpdate({ cover_path: path })}
            />
          </div>

          <div>
            <p className="mb-1 text-xs font-medium text-ink-400">Archivo de audio (mp3, etc.)</p>
            <FileUploadField
              dayNumber={dayNumber}
              accept="audio/*"
              currentPath={item.media_path}
              onUploaded={(path) => onUpdate({ media_path: path })}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function MediaFields({
  dayNumber,
  content,
  mediaPath,
  accept,
  onContentChange,
  onMediaUploaded,
}: {
  dayNumber: number
  content: string
  mediaPath: string | null
  accept: string
  onContentChange: (content: string) => void
  onMediaUploaded: (path: string) => void
}) {
  return (
    <div className="space-y-2">
      <input
        type="text"
        value={content}
        onChange={(e) => onContentChange(e.target.value)}
        placeholder="Descripción / texto alternativo (opcional)"
        className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
      />
      <FileUploadField dayNumber={dayNumber} accept={accept} currentPath={mediaPath} onUploaded={onMediaUploaded} />
    </div>
  )
}

function FileUploadField({
  dayNumber,
  accept,
  currentPath,
  onUploaded,
}: {
  dayNumber: number
  accept: string
  currentPath: string | null
  onUploaded: (path: string) => void
}) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'error'>('idle')
  const [uploadError, setUploadError] = useState<string | null>(null)

  async function handleFile(file: File) {
    const validationError = validateFile(file)
    if (validationError) {
      setUploadState('error')
      setUploadError(validationError)
      return
    }
    setUploadState('uploading')
    setUploadError(null)
    try {
      const path = await uploadGiftMedia(dayNumber, file)
      onUploaded(path)
      setUploadState('idle')
    } catch (err) {
      setUploadState('error')
      setUploadError(err instanceof Error ? err.message : 'Error al subir el archivo')
    }
  }

  return (
    <div>
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleFile(file)
        }}
        className="block w-full text-xs text-ink-400 file:mr-3 file:rounded-full file:border-0 file:bg-gold-500/15 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-gold-300"
      />
      {uploadState === 'uploading' && <p className="mt-1 text-xs text-ink-400">Subiendo…</p>}
      {uploadState === 'error' && <p className="mt-1 text-xs text-red-400">{uploadError}</p>}
      {currentPath && uploadState !== 'uploading' && (
        <p className="mt-1 truncate text-xs text-emerald-400">Archivo listo: {currentPath.split('/').pop()}</p>
      )}
    </div>
  )
}

function IconButton({
  children,
  onClick,
  disabled,
  danger,
  label,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
  danger?: boolean
  label: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={[
        'flex h-7 w-7 items-center justify-center rounded-md text-xs transition-colors disabled:opacity-30',
        danger ? 'text-red-400 hover:bg-red-900/30' : 'text-ink-300 hover:bg-ink-700',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
