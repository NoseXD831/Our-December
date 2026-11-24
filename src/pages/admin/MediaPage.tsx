import { useEffect, useState } from 'react'
import { deleteGiftMedia, getAdminMediaUrl, listAllMedia, type MediaObject } from '@/services/media'
import { useToast } from '@/hooks/useToast'

export default function MediaPage() {
  const [media, setMedia] = useState<MediaObject[]>([])
  const [loading, setLoading] = useState(true)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const { showError, showSuccess } = useToast()

  useEffect(() => {
    void load()
  }, [])

  async function load() {
    setLoading(true)
    try {
      const files = await listAllMedia()
      setMedia(files)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo cargar los archivos.')
    } finally {
      setLoading(false)
    }
  }

  async function handlePreview(path: string) {
    if (previews[path]) return
    try {
      const url = await getAdminMediaUrl(path)
      if (url) setPreviews((p) => ({ ...p, [path]: url }))
      else showError('No se pudo generar la vista previa de este archivo.')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo cargar la vista previa.')
    }
  }

  async function handleDelete(path: string) {
    if (!confirm('¿Eliminar este archivo? Si está en uso en un regalo, dejará de mostrarse.')) return
    try {
      await deleteGiftMedia(path)
      setMedia((m) => m.filter((f) => f.path !== path))
      showSuccess('Archivo eliminado.')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo eliminar el archivo.')
    }
  }

  return (
    <div>
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Archivos multimedia</h1>
      <p className="mb-6 text-sm text-ink-400">
        Todo lo que subes desde el editor de cada regalo aparece aquí, agrupado por día.
      </p>

      {loading ? (
        <p className="text-sm text-ink-400">Cargando…</p>
      ) : media.length === 0 ? (
        <p className="text-sm text-ink-500">Todavía no se ha subido ningún archivo.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((file) => (
            <div key={file.path} className="rounded-xl border border-ink-700 bg-ink-800/40 p-3">
              <button
                type="button"
                onClick={() => handlePreview(file.path)}
                className="mb-2 flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-ink-900 text-xs text-ink-500"
              >
                {previews[file.path] ? (
                  <img src={previews[file.path]} alt={file.name} className="h-full w-full object-cover" />
                ) : (
                  'Ver'
                )}
              </button>
              <p className="truncate text-xs text-ink-300">{file.name}</p>
              <p className="text-[11px] text-ink-500">Día {file.usedByGiftDay}</p>
              <button
                onClick={() => handleDelete(file.path)}
                className="mt-2 w-full rounded-full border border-red-900 py-1 text-xs font-medium text-red-400 hover:bg-red-900/20"
              >
                Eliminar
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
