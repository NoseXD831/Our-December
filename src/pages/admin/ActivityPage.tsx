import { useEffect, useState } from 'react'
import { adminFetchActivity, type ActivityEvent } from '@/services/activity'
import { formatGuayaquilDateTime } from '@/lib/timezone'

export default function ActivityPage() {
  const [events, setEvents] = useState<ActivityEvent[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    adminFetchActivity()
      .then(setEvents)
      .catch(() => setError(true))
  }, [])

  return (
    <div className="max-w-lg">
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Actividad</h1>
      <p className="mb-6 text-sm text-ink-400">
        Cada vez que se toca un día en la web pública queda registrado aquí, con la hora (Guayaquil), el
        tipo de dispositivo y una ubicación aproximada (por IP, no GPS — nunca se le pide permiso de
        ubicación).
      </p>

      {error && <p className="text-sm text-red-400">No se pudo cargar la actividad.</p>}

      {!error && !events && <p className="text-sm text-ink-400">Cargando…</p>}

      {events && events.length === 0 && (
        <p className="rounded-lg border border-dashed border-ink-700 p-4 text-center text-sm text-ink-500">
          Todavía no hay actividad registrada.
        </p>
      )}

      {events && events.length > 0 && (
        <ul className="space-y-2">
          {events.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between rounded-xl border border-ink-700 bg-ink-800/40 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-ink-50">Día {event.day_number}</p>
                <p className="text-xs text-ink-500">{formatGuayaquilDateTime(event.created_at)}</p>
                <p className="mt-0.5 text-xs text-ink-400">
                  {event.device_label ?? 'Dispositivo desconocido'}
                  {event.location_label ? ` · ${event.location_label}` : ''}
                </p>
              </div>
              <span
                className={[
                  'rounded-full px-2 py-0.5 text-[11px] font-medium',
                  event.event_type === 'opened' ? 'bg-emerald-900/30 text-emerald-300' : 'bg-amber-900/30 text-amber-300',
                ].join(' ')}
              >
                {event.event_type === 'opened' ? 'Abrió el regalo' : 'Intentó ver (bloqueado)'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
