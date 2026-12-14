import { useEffect, useMemo, useState } from 'react'
import { adminFetchActivity, adminFetchSessions, type ActivityEvent, type VisitSession } from '@/services/activity'
import { formatGuayaquilDateTime } from '@/lib/timezone'

const EVENT_LABELS: Record<string, string> = {
  opened: 'Abrió el regalo',
  locked_attempt: 'Intentó ver (bloqueado)',
  enter_calendar: 'Entró al calendario',
  exit_calendar: 'Salió del calendario',
  session_start: 'Inicio de visita',
  heartbeat: 'Seguía activa/o',
  quiz_started: 'Inició el juego del día 7',
  quiz_finished: 'Terminó el juego del día 7',
  quiz_answer: 'Respondió una pregunta del juego',
  question_asked: 'Hizo una pregunta',
  question_answered_view: 'Consultó tus respuestas',
  entered_ask_questions: 'Entró a hacer preguntas',
  entered_view_answers: 'Entró a ver respuestas',
  button_interaction: 'Interactuó con un botón',
}

const ONLINE_WINDOW_MS = 90_000 // ~3x the 30s heartbeat interval

export default function ActivityPage() {
  const [events, setEvents] = useState<ActivityEvent[] | null>(null)
  const [sessions, setSessions] = useState<VisitSession[] | null>(null)
  const [error, setError] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')

  useEffect(() => {
    Promise.all([adminFetchActivity(), adminFetchSessions()])
      .then(([e, s]) => {
        setEvents(e)
        setSessions(s)
      })
      .catch(() => setError(true))
  }, [])

  const eventTypes = useMemo(() => {
    const set = new Set((events ?? []).map((e) => e.event_type))
    return Array.from(set)
  }, [events])

  const filtered = useMemo(() => {
    if (!events) return null
    return events.filter((e) => {
      if (typeFilter !== 'all' && e.event_type !== typeFilter) return false
      if (dateFilter && !e.created_at.startsWith(dateFilter)) return false
      return true
    })
  }, [events, typeFilter, dateFilter])

  const now = Date.now()

  return (
    <div className="max-w-2xl">
      <h1 className="mb-1 text-xl font-semibold text-ink-50">Actividad</h1>
      <p className="mb-6 text-sm text-ink-400">
        Visitas, entradas/salidas del calendario, regalos abiertos, el juego del día 7 y las preguntas que Luana te
        haga quedan registrados aquí, con hora de Guayaquil, dispositivo y ubicación aproximada (por IP, nunca GPS).
      </p>

      {error && <p className="text-sm text-red-400">No se pudo cargar la actividad.</p>}

      {sessions && sessions.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-ink-400">Sesiones de visita</h2>
          <ul className="space-y-2">
            {sessions.slice(0, 8).map((s) => {
              const online = !s.ended_at && now - new Date(s.last_seen_at).getTime() < ONLINE_WINDOW_MS
              const durationMin = Math.max(
                0,
                Math.round((new Date(s.last_seen_at).getTime() - new Date(s.first_seen_at).getTime()) / 60000),
              )
              return (
                <li
                  key={s.session_id}
                  className="flex items-center justify-between rounded-xl border border-ink-700 bg-ink-800/40 px-4 py-3"
                >
                  <div>
                    <p className="text-sm text-ink-100">
                      {s.device_label ?? 'Dispositivo desconocido'}
                      {s.location_label ? ` · ${s.location_label}` : ''}
                    </p>
                    <p className="text-xs text-ink-500">
                      Última actividad: {formatGuayaquilDateTime(s.last_seen_at)} · ~{durationMin} min de sesión
                    </p>
                  </div>
                  <span
                    className={[
                      'rounded-full px-2 py-0.5 text-[11px] font-medium',
                      online ? 'bg-emerald-900/30 text-emerald-300' : 'bg-ink-700 text-ink-400',
                    ].join(' ')}
                  >
                    {online ? 'En línea (aprox.)' : 'Desconectada/o'}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-sm text-ink-200"
        >
          <option value="all">Todos los tipos</option>
          {eventTypes.map((t) => (
            <option key={t} value={t}>
              {EVENT_LABELS[t] ?? t}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-ink-700 bg-ink-800 px-3 py-1.5 text-sm text-ink-200"
        />
        {(typeFilter !== 'all' || dateFilter) && (
          <button
            type="button"
            onClick={() => {
              setTypeFilter('all')
              setDateFilter('')
            }}
            className="rounded-lg px-3 py-1.5 text-sm text-ink-400 hover:text-gold-300"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {!error && !filtered && <p className="text-sm text-ink-400">Cargando…</p>}

      {filtered && filtered.length === 0 && (
        <p className="rounded-lg border border-dashed border-ink-700 p-4 text-center text-sm text-ink-500">
          No hay actividad para este filtro.
        </p>
      )}

      {filtered && filtered.length > 0 && (
        <ul className="space-y-2">
          {filtered.map((event) => (
            <li
              key={event.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-800/40 px-4 py-3"
            >
              <div>
                <p className="text-sm font-medium text-ink-50">
                  {event.day_number ? `Día ${event.day_number}` : 'General'}
                </p>
                <p className="text-xs text-ink-500">{formatGuayaquilDateTime(event.created_at)}</p>
                <p className="mt-0.5 text-xs text-ink-400">
                  {event.device_label ?? 'Dispositivo desconocido'}
                  {event.location_label ? ` · ${event.location_label}` : ''}
                </p>
                {event.description && <p className="mt-0.5 text-xs italic text-ink-500">{event.description}</p>}
              </div>
              <span
                className={[
                  'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                  event.event_type === 'opened'
                    ? 'bg-emerald-900/30 text-emerald-300'
                    : event.event_type === 'locked_attempt'
                      ? 'bg-amber-900/30 text-amber-300'
                      : 'bg-ink-700 text-ink-300',
                ].join(' ')}
              >
                {EVENT_LABELS[event.event_type] ?? event.event_type}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
