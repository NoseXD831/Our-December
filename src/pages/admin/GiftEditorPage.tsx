import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ContentBlockEditor from '@/components/admin/ContentBlockEditor'
import PreviewModal from '@/components/admin/PreviewModal'
import { adminDeleteGift, adminFetchGiftWithItems, adminReplaceGiftItems, adminUpsertGift } from '@/services/gifts'
import { guayaquilLocalToUtcIso, utcIsoToGuayaquilLocal } from '@/lib/timezone'
import { useToast } from '@/hooks/useToast'
import type { GiftItemDraft } from '@/types/gift'

const ADMIN_ROUTE = (import.meta.env.VITE_ADMIN_ROUTE || '').replace(/^\/+|\/+$/g, '')

export default function GiftEditorPage() {
  const { day } = useParams<{ day: string }>()
  const dayNumber = Number(day)
  const navigate = useNavigate()

  const [loading, setLoading] = useState(true)
  const [giftId, setGiftId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [unlockLocal, setUnlockLocal] = useState(() => defaultUnlockLocal(dayNumber))
  const [enabled, setEnabled] = useState(false)
  const [items, setItems] = useState<GiftItemDraft[]>([])
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const { showError, showSuccess } = useToast()

  useEffect(() => {
    if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > 24) {
      navigate(`/${ADMIN_ROUTE}`)
      return
    }
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayNumber])

  async function load() {
    setLoading(true)
    try {
      const { gift, items: loadedItems } = await adminFetchGiftWithItems(dayNumber)
      if (gift) {
        setGiftId(gift.id)
        setTitle(gift.title ?? '')
        setDescription(gift.description ?? '')
        setUnlockLocal(utcIsoToGuayaquilLocal(gift.unlock_at))
        setEnabled(gift.enabled)
        setItems(
          loadedItems.map((it) => ({
            id: it.id,
            type: it.type,
            content: it.content ?? '',
            media_path: it.media_path,
            cover_path: it.cover_path,
            sort_order: it.sort_order,
          })),
        )
      } else {
        setGiftId(null)
        setTitle('')
        setDescription('')
        setUnlockLocal(defaultUnlockLocal(dayNumber))
        setEnabled(false)
        setItems([])
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo cargar este regalo.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    setSaveError(null)
    setSaved(false)
    try {
      const gift = await adminUpsertGift({
        day_number: dayNumber,
        title,
        description,
        unlock_at: guayaquilLocalToUtcIso(unlockLocal),
        enabled,
      })
      await adminReplaceGiftItems(gift.id, items)
      setGiftId(gift.id)
      setSaved(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo guardar.'
      setSaveError(message)
      showError(message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!giftId) return
    if (!confirm(`¿Eliminar por completo el regalo del día ${dayNumber}? Esta acción no se puede deshacer.`)) return
    try {
      await adminDeleteGift(giftId)
      showSuccess('Regalo eliminado.')
      navigate(`/${ADMIN_ROUTE}`)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo eliminar el regalo.')
    }
  }

  if (loading) {
    return <p className="text-sm text-ink-400">Cargando…</p>
  }

  return (
    <div className="max-w-2xl">
      <button
        onClick={() => navigate(`/${ADMIN_ROUTE}`)}
        className="mb-4 text-sm text-ink-400 hover:text-ink-200"
      >
        ← Volver al dashboard
      </button>

      <h1 className="mb-6 font-display text-2xl text-ink-50">Día {dayNumber}</h1>

      <div className="space-y-5 rounded-2xl border border-ink-700 bg-ink-800/40 p-5">
        <Field label="Título">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>

        <Field label="Descripción">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full resize-y rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Disponible desde (hora de Guayaquil)">
            <input
              type="datetime-local"
              value={unlockLocal}
              onChange={(e) => setUnlockLocal(e.target.value)}
              className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
            />
          </Field>

          <Field label="Estado">
            <label className="flex items-center gap-2 pt-2">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-ink-600 bg-ink-900 text-gold-500 focus:ring-gold-500"
              />
              <span className="text-sm text-ink-200">Activado</span>
            </label>
          </Field>
        </div>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-400">Contenido</h2>
        <ContentBlockEditor dayNumber={dayNumber} items={items} onChange={setItems} />
      </div>

      {saveError && <p className="mt-4 text-sm text-red-400">{saveError}</p>}
      {saved && !saveError && <p className="mt-4 text-sm text-emerald-400">Guardado.</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-full bg-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-950 hover:bg-gold-400 disabled:opacity-60"
        >
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
        <button
          onClick={() => setShowPreview(true)}
          className="rounded-full border border-ink-600 px-5 py-2.5 text-sm font-medium text-ink-200 hover:border-gold-500/50"
        >
          Previsualizar
        </button>
        {giftId && (
          <button
            onClick={handleDelete}
            className="rounded-full border border-red-900 px-5 py-2.5 text-sm font-medium text-red-400 hover:bg-red-900/20"
          >
            Eliminar regalo
          </button>
        )}
      </div>

      {showPreview && (
        <PreviewModal title={title} description={description} items={items} onClose={() => setShowPreview(false)} />
      )}
    </div>
  )
}

function defaultUnlockLocal(dayNumber: number): string {
  const d = Number.isInteger(dayNumber) ? dayNumber : 1
  const month = String(12).padStart(2, '0')
  const day = String(Math.min(Math.max(d, 1), 24)).padStart(2, '0')
  return `2026-${month}-${day}T00:00`
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-300">{label}</span>
      {children}
    </label>
  )
}
