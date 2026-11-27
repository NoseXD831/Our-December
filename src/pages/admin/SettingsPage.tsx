import { useEffect, useRef, useState, type ReactNode } from 'react'
import { fetchSiteSettings, updateSiteSettings } from '@/services/settings'
import { uploadSiteImage, getSiteImageSignedUrl, validateFile } from '@/services/media'
import { exportBackup } from '@/services/backup'
import { useToast } from '@/hooks/useToast'
import { DEFAULT_TILE_COLORS } from '@/components/public/DayTile'
import type { SiteTheme } from '@/types/gift'

const COLOR_PRESETS = [
  { label: 'Beige (por defecto)', value: '#f7f0e2' },
  { label: 'Rosa suave', value: '#f3dedb' },
  { label: 'Verde salvia', value: '#e3e8dc' },
  { label: 'Azul noche', value: '#1f2430' },
  { label: 'Negro', value: '#111111' },
]

export default function SettingsPage() {
  const [siteTitle, setSiteTitle] = useState('')
  const [siteSubtitle, setSiteSubtitle] = useState('')
  const [introText, setIntroText] = useState('')
  const [calendarStartDate, setCalendarStartDate] = useState('')

  const [giverName, setGiverName] = useState('')
  const [welcomeSubtitle, setWelcomeSubtitle] = useState('')
  const [bgColor, setBgColor] = useState(COLOR_PRESETS[0].value)
  const [bgImagePath, setBgImagePath] = useState<string | null>(null)
  const [bgImagePreview, setBgImagePreview] = useState<string | null>(null)
  const [showDecorations, setShowDecorations] = useState(true)
  const [desktopTileScale, setDesktopTileScale] = useState<NonNullable<SiteTheme['desktopTileScale']>>('normal')
  const [tileColors, setTileColors] = useState<string[]>(DEFAULT_TILE_COLORS)
  const [uploadingBg, setUploadingBg] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [exporting, setExporting] = useState(false)
  const { showError, showSuccess } = useToast()

  useEffect(() => {
    void load()
  }, [])

  async function load() {
    setLoading(true)
    let settings
    try {
      settings = await fetchSiteSettings()
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo cargar la configuración.')
      setLoading(false)
      return
    }
    if (settings) {
      setSiteTitle(settings.site_title)
      setSiteSubtitle(settings.site_subtitle)
      setIntroText(settings.intro_text ?? '')
      setCalendarStartDate(settings.calendar_start_date)

      const theme: SiteTheme = settings.theme ?? {}
      setGiverName(theme.giverName ?? '')
      setWelcomeSubtitle(theme.welcomeSubtitle ?? '')
      setBgColor(theme.bgColor ?? COLOR_PRESETS[0].value)
      setShowDecorations(theme.showDecorations ?? true)
      setDesktopTileScale(theme.desktopTileScale ?? 'normal')
      setTileColors(theme.tileColors && theme.tileColors.length > 0 ? theme.tileColors : DEFAULT_TILE_COLORS)
      if (theme.bgImagePath) {
        setBgImagePath(theme.bgImagePath)
        const url = await getSiteImageSignedUrl(theme.bgImagePath)
        setBgImagePreview(url)
      }
    }
    setLoading(false)
  }

  async function handleBgImage(file: File) {
    const validationError = validateFile(file)
    if (validationError) {
      setUploadError(validationError)
      return
    }
    setUploadingBg(true)
    setUploadError(null)
    try {
      const path = await uploadSiteImage(file)
      setBgImagePath(path)
      const url = await getSiteImageSignedUrl(path)
      setBgImagePreview(url)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'No se pudo subir la imagen')
    } finally {
      setUploadingBg(false)
    }
  }

  function removeBgImage() {
    setBgImagePath(null)
    setBgImagePreview(null)
  }

  async function handleSave() {
    setSaving(true)
    setSaved(false)
    try {
      await updateSiteSettings({
        site_title: siteTitle,
        site_subtitle: siteSubtitle,
        intro_text: introText,
        calendar_start_date: calendarStartDate,
        theme: {
          giverName,
          welcomeSubtitle,
          bgColor,
          bgImagePath,
          showDecorations,
          desktopTileScale,
          tileColors,
        },
      })
      setSaved(true)
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo guardar la configuración. Intenta de nuevo.')
    } finally {
      setSaving(false)
    }
  }

  async function handleExport() {
    setExporting(true)
    try {
      await exportBackup()
      showSuccess('Backup descargado.')
    } catch (err) {
      showError(err instanceof Error ? err.message : 'No se pudo generar el backup.')
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <p className="text-sm text-ink-400">Cargando…</p>

  return (
    <div className="max-w-lg">
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Configuración general</h1>
      <p className="mb-6 text-sm text-ink-400">
        Lo que cambies aquí se guarda y se queda así hasta que lo vuelvas a tocar.
      </p>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gold-400">
        Pantalla de bienvenida (lo primero que ve, antes del calendario)
      </h2>
      <div className="mb-6 space-y-4 rounded-2xl border border-ink-700 bg-ink-800/40 p-5">
        <Field label='Nombre para el saludo (ej. "Tienes un regalo de ___")'>
          <input
            value={giverName}
            onChange={(e) => setGiverName(e.target.value)}
            placeholder="Sti"
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
          <p className="mt-1 text-xs text-ink-500">
            {giverName.trim()
              ? `Se mostrará: "Tienes un regalo de ${giverName.trim()}"`
              : 'Déjalo vacío para mostrar el "Nombre del sitio" de la sección Calendario en su lugar.'}
          </p>
        </Field>
        <Field label="Subtítulo de bienvenida (opcional, solo aparece en esta pantalla)">
          <input
            value={welcomeSubtitle}
            onChange={(e) => setWelcomeSubtitle(e.target.value)}
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>
      </div>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gold-400">
        Calendario (después de tocar "Aceptar")
      </h2>
      <div className="mb-6 space-y-4 rounded-2xl border border-ink-700 bg-ink-800/40 p-5">
        <Field label="Nombre del sitio">
          <input
            value={siteTitle}
            onChange={(e) => setSiteTitle(e.target.value)}
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>
        <Field label="Subtítulo del calendario (opcional)">
          <input
            value={siteSubtitle}
            onChange={(e) => setSiteSubtitle(e.target.value)}
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>
        <Field label="Texto introductorio (opcional)">
          <textarea
            value={introText}
            onChange={(e) => setIntroText(e.target.value)}
            rows={2}
            className="w-full resize-y rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>
        <Field label="Fecha inicial del calendario">
          <input
            type="date"
            value={calendarStartDate}
            onChange={(e) => setCalendarStartDate(e.target.value)}
            className="w-full rounded-lg border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-ink-50 outline-none focus:border-gold-500"
          />
        </Field>
      </div>

      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gold-400">Apariencia</h2>
      <div className="mb-6 space-y-4 rounded-2xl border border-ink-700 bg-ink-800/40 p-5">
        <div>
          <span className="mb-2 block text-xs font-medium text-ink-300">Color de fondo</span>
          <div className="flex flex-wrap gap-2">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setBgColor(preset.value)}
                title={preset.label}
                className={[
                  'h-9 w-9 rounded-full border-2 transition-transform',
                  bgColor === preset.value ? 'scale-110 border-gold-400' : 'border-ink-600',
                ].join(' ')}
                style={{ backgroundColor: preset.value }}
              />
            ))}
            <label className="flex h-9 items-center gap-2 rounded-full border border-ink-600 px-3 text-xs text-ink-300">
              Personalizado
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="h-5 w-5 cursor-pointer border-none bg-transparent p-0"
              />
            </label>
          </div>
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium text-ink-300">
            Colores de las cajas del calendario (se van repitiendo entre los 24 días)
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {tileColors.map((color, i) => (
              <div key={i} className="relative">
                <label className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-ink-600">
                  <input
                    type="color"
                    value={color}
                    onChange={(e) =>
                      setTileColors((colors) => colors.map((c, idx) => (idx === i ? e.target.value : c)))
                    }
                    className="h-7 w-7 cursor-pointer appearance-none rounded-full border-none bg-transparent p-0"
                    style={{ backgroundColor: color }}
                  />
                </label>
                {tileColors.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setTileColors((colors) => colors.filter((_, idx) => idx !== i))}
                    aria-label="Quitar color"
                    className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink-700 text-[9px] text-ink-200 hover:bg-red-900"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            {tileColors.length < 10 && (
              <button
                type="button"
                onClick={() => setTileColors((colors) => [...colors, '#c69a4e'])}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-ink-600 text-sm text-ink-400 hover:border-gold-500/50 hover:text-gold-300"
              >
                +
              </button>
            )}
            <button
              type="button"
              onClick={() => setTileColors(DEFAULT_TILE_COLORS)}
              className="ml-2 text-xs text-ink-400 underline hover:text-ink-200"
            >
              Restaurar por defecto
            </button>
          </div>
        </div>

        <div>
          <span className="mb-2 block text-xs font-medium text-ink-300">
            Imagen de fondo (opcional — se pone encima del color)
          </span>
          {bgImagePreview && (
            <div className="relative mb-2 h-28 w-full overflow-hidden rounded-lg border border-ink-700">
              <img src={bgImagePreview} alt="Fondo actual" className="h-full w-full object-cover" />
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleBgImage(file)
            }}
            className="block w-full text-xs text-ink-400 file:mr-3 file:rounded-full file:border-0 file:bg-gold-500/15 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-gold-300"
          />
          {uploadingBg && <p className="mt-1 text-xs text-ink-400">Subiendo…</p>}
          {uploadError && <p className="mt-1 text-xs text-red-400">{uploadError}</p>}
          {bgImagePath && !uploadingBg && (
            <button
              type="button"
              onClick={removeBgImage}
              className="mt-2 text-xs font-medium text-red-400 hover:underline"
            >
              Quitar imagen de fondo
            </button>
          )}
        </div>

        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showDecorations}
            onChange={(e) => setShowDecorations(e.target.checked)}
            className="h-4 w-4 rounded border-ink-600 bg-ink-900 text-gold-500 focus:ring-gold-500"
          />
          <span className="text-sm text-ink-200">Mostrar copos de nieve y ramitas navideñas decorativas</span>
        </label>

        <div>
          <span className="mb-2 block text-xs font-medium text-ink-300">
            Tamaño del calendario en computadora / laptop (en el celular siempre se ajusta solo)
          </span>
          <div className="flex gap-2">
            {(
              [
                { value: 'normal', label: 'Normal' },
                { value: 'large', label: 'Grande' },
                { value: 'xlarge', label: 'Extra grande' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDesktopTileScale(opt.value)}
                className={[
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                  desktopTileScale === opt.value
                    ? 'border-gold-400 bg-gold-500/15 text-gold-300'
                    : 'border-ink-600 text-ink-300 hover:border-gold-500/50',
                ].join(' ')}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {saved && <p className="mt-3 text-sm text-emerald-400">Guardado.</p>}

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-5 rounded-full bg-gold-500 px-5 py-2.5 text-sm font-semibold text-ink-950 hover:bg-gold-400 disabled:opacity-60"
      >
        {saving ? 'Guardando…' : 'Guardar cambios'}
      </button>

      <h2 className="mb-2 mt-10 text-sm font-semibold uppercase tracking-wide text-gold-400">Backup</h2>
      <div className="rounded-2xl border border-ink-700 bg-ink-800/40 p-5">
        <p className="mb-3 text-sm text-ink-400">
          Descarga un archivo JSON con toda la configuración, los 24 regalos y su contenido (rutas de archivos, no
          los archivos en sí). Sirve para reconstruir todo rápido si algo falla en Supabase.
        </p>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="rounded-full border border-ink-600 px-5 py-2.5 text-sm font-medium text-ink-200 hover:border-gold-500/50 disabled:opacity-60"
        >
          {exporting ? 'Generando…' : 'Exportar backup (JSON)'}
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-300">{label}</span>
      {children}
    </label>
  )
}
