import GiftContentBlock from '@/components/public/GiftContentBlock'
import type { GiftItemDraft } from '@/types/gift'

interface Props {
  title: string
  description: string
  items: GiftItemDraft[]
  onClose: () => void
}

export default function PreviewModal({ title, description, items, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/80 p-4">
      <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold-500/20 bg-ink-900 p-6 shadow-soft">
        <p className="mb-3 text-xs uppercase tracking-wide text-ink-500">Vista previa (como lo vería tu novia)</p>
        {title && <h3 className="mb-2 font-display text-xl text-ink-50">{title}</h3>}
        {description && (
          <p className="mb-4 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-200">{description}</p>
        )}
        {items.length === 0 ? (
          <p className="text-sm text-ink-400">Este regalo todavía está preparando su momento.</p>
        ) : (
          <div className="space-y-4">
            {items.map((item, i) => (
              <GiftContentBlock
                key={i}
                item={{
                  id: String(i),
                  gift_id: '',
                  type: item.type,
                  content: item.content || null,
                  media_path: item.media_path,
                  cover_path: item.cover_path,
                  sort_order: i,
                  created_at: '',
                  updated_at: '',
                }}
              />
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full rounded-full border border-gold-500/40 px-5 py-3 text-sm font-medium text-gold-200 hover:bg-gold-500/10"
        >
          Cerrar vista previa
        </button>
      </div>
    </div>
  )
}
