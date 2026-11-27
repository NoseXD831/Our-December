/**
 * All "is this unlocked yet" decisions must agree regardless of the visitor's
 * own device timezone or clock quirks. We don't compare raw Date objects from
 * the browser against a naive parse of unlock_at; instead everything is
 * normalized through the America/Guayaquil civil calendar, and the real
 * authority is the database (see supabase/migrations) which performs the same
 * comparison in UTC using `unlock_at timestamptz`.
 *
 * `unlock_at` is stored as a timestamptz (true instant, UTC under the hood).
 * The admin panel lets the person pick a date + time which we interpret as
 * America/Guayaquil local time (UTC-05:00, no DST) before saving, so "2026-12-01
 * 00:00" means midnight in Guayaquil, not UTC.
 */

export const APP_TIMEZONE = 'America/Guayaquil'
// Ecuador has observed a fixed UTC-05:00 offset with no DST since 2010.
const GUAYAQUIL_OFFSET_MINUTES = -5 * 60

/** Converts a "YYYY-MM-DDTHH:mm" local (Guayaquil) datetime string into a UTC ISO instant. */
export function guayaquilLocalToUtcIso(dateTimeLocal: string): string {
  const [datePart, timePart = '00:00'] = dateTimeLocal.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, minute] = timePart.split(':').map(Number)

  // Treat the given wall-clock time as Guayaquil time, then shift to UTC.
  const asUtcMillis = Date.UTC(year, month - 1, day, hour, minute, 0) - GUAYAQUIL_OFFSET_MINUTES * 60 * 1000
  return new Date(asUtcMillis).toISOString()
}

/** Converts a UTC ISO instant into a "YYYY-MM-DDTHH:mm" string for Guayaquil local time, for form inputs. */
export function utcIsoToGuayaquilLocal(isoUtc: string): string {
  const d = new Date(isoUtc)
  const shifted = new Date(d.getTime() + GUAYAQUIL_OFFSET_MINUTES * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}T${pad(
    shifted.getUTCHours(),
  )}:${pad(shifted.getUTCMinutes())}`
}

/** Human-friendly "1 de diciembre, 00:00" rendering in Guayaquil time, independent of viewer device TZ. */
export function formatGuayaquilDateTime(isoUtc: string): string {
  return new Intl.DateTimeFormat('es-EC', {
    timeZone: APP_TIMEZONE,
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoUtc))
}

/**
 * Client-side availability check. This is ONLY used for UI purposes (showing a
 * countdown, deciding whether to even attempt to fetch full content). It must
 * NEVER be the thing that actually gates access to gift content — that's
 * enforced server-side by Postgres RLS comparing unlock_at (timestamptz) to
 * now() in the database itself, which is authoritative and immune to a
 * visitor changing their device clock.
 */
export function isPastUnlock(unlockAtIso: string, nowIso: string = new Date().toISOString()): boolean {
  return new Date(nowIso).getTime() >= new Date(unlockAtIso).getTime()
}

/**
 * For a day that was never configured in the admin panel (no row in `gifts`
 * at all, so unlock_at is null), we still want to show a countdown. This
 * derives a sensible default: calendar_start_date + (dayNumber - 1) days, at
 * midnight Guayaquil time — purely cosmetic, never used to gate real content.
 */
export function defaultUnlockForDay(calendarStartDate: string, dayNumber: number): string {
  const [year, month, day] = calendarStartDate.split('-').map(Number)
  const base = new Date(Date.UTC(year, month - 1, day))
  base.setUTCDate(base.getUTCDate() + (dayNumber - 1))
  const y = base.getUTCFullYear()
  const m = String(base.getUTCMonth() + 1).padStart(2, '0')
  const d = String(base.getUTCDate()).padStart(2, '0')
  return guayaquilLocalToUtcIso(`${y}-${m}-${d}T00:00`)
}

/** "Faltan 3 días" / "Falta 1 día" / "Falta menos de un día" — purely cosmetic, same caveat as isPastUnlock above. */
export function getCountdownLabel(unlockAtIso: string, nowIso: string = new Date().toISOString()): string | null {
  const diffMs = new Date(unlockAtIso).getTime() - new Date(nowIso).getTime()
  if (diffMs <= 0) return null
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return 'Falta menos de un día'
  if (diffDays === 1) return 'Falta 1 día'
  return `Faltan ${diffDays} días`
}
