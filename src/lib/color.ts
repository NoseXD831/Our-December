/** Converts a "#rrggbb" hex color into an "rgba(r,g,b,alpha)" string. Falls back to a neutral gray on bad input. */
export function hexToRgba(hex: string, alpha: number): string {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.trim())
  if (!match) return `rgba(120,120,120,${alpha})`
  const r = parseInt(match[1], 16)
  const g = parseInt(match[2], 16)
  const b = parseInt(match[3], 16)
  return `rgba(${r},${g},${b},${alpha})`
}
