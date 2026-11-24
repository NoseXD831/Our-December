/**
 * Lightweight, permission-free device + approximate location detection.
 *
 * - getDeviceLabel(): reads navigator.userAgent only. No prompt, no API.
 * - getApproxLocation(): calls a keyless, CORS-friendly IP-geolocation API
 *   straight from the browser. This is coarse, IP-based (city/country level),
 *   NOT the browser's GPS Geolocation API — so there is no permission popup
 *   and nothing is ever shown to the visitor. If it's blocked, slow, or the
 *   visitor is on a VPN, it just fails quietly and returns null.
 */

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Desconocido'
  const ua = navigator.userAgent || ''

  let os = 'Dispositivo'
  if (/iPhone/i.test(ua)) os = 'iPhone'
  else if (/iPad/i.test(ua)) os = 'iPad'
  else if (/Android/i.test(ua)) os = 'Android'
  else if (/Windows/i.test(ua)) os = 'Windows'
  else if (/Mac OS X/i.test(ua)) os = 'Mac'
  else if (/Linux/i.test(ua)) os = 'Linux'

  let browser = ''
  if (/Edg\//i.test(ua)) browser = 'Edge'
  else if (/OPR\//i.test(ua) || /Opera/i.test(ua)) browser = 'Opera'
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome'
  else if (/CriOS/i.test(ua)) browser = 'Chrome'
  else if (/FxiOS/i.test(ua) || /Firefox\//i.test(ua)) browser = 'Firefox'
  else if (/Safari\//i.test(ua)) browser = 'Safari'

  return browser ? `${os} • ${browser}` : os
}

export async function getApproxLocation(): Promise<string | null> {
  try {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 2500)
    const res = await fetch('https://get.geojs.io/v1/ip/geo.json', { signal: controller.signal })
    clearTimeout(timeout)
    if (!res.ok) return null
    const data = (await res.json()) as { city?: string; country?: string }
    const parts = [data.city, data.country].filter((p) => p && p.trim().length > 0)
    return parts.length > 0 ? parts.join(', ') : null
  } catch {
    return null
  }
}
