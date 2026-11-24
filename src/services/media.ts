import { supabase, GIFTS_BUCKET } from '@/lib/supabase'

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/wav',
  'audio/mp4',
  'audio/ogg',
]

export const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024 // 25 MB, matches bucket config

export interface MediaObject {
  path: string
  name: string
  size: number | null
  updatedAt: string | null
  usedByGiftDay: number | null
}

export function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return `Formato no permitido: ${file.type || 'desconocido'}`
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `El archivo supera el tamaño máximo (${Math.round(MAX_FILE_SIZE_BYTES / 1024 / 1024)}MB)`
  }
  return null
}

function slugifyFileName(name: string): string {
  const dot = name.lastIndexOf('.')
  const base = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ''
  const safeBase = base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
  return `${safeBase || 'archivo'}${ext.toLowerCase()}`
}

export async function uploadGiftMedia(
  dayNumber: number,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<string> {
  const validationError = validateFile(file)
  if (validationError) throw new Error(validationError)

  const path = `day-${dayNumber}/${Date.now()}-${slugifyFileName(file.name)}`

  // supabase-js v2 doesn't expose granular upload progress for storage yet;
  // we report discrete stages instead of a continuous percentage.
  onProgress?.(10)
  const { error } = await supabase.storage.from(GIFTS_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  onProgress?.(100)

  if (error) throw error
  return path
}

export async function deleteGiftMedia(path: string): Promise<void> {
  const { error } = await supabase.storage.from(GIFTS_BUCKET).remove([path])
  if (error) throw error
}

export async function listAllMedia(): Promise<MediaObject[]> {
  const dayFolders = Array.from({ length: 24 }, (_, i) => `day-${i + 1}`)
  const results: MediaObject[] = []

  for (const folder of dayFolders) {
    const { data, error } = await supabase.storage.from(GIFTS_BUCKET).list(folder, { limit: 100 })
    if (error) continue
    for (const obj of data ?? []) {
      results.push({
        path: `${folder}/${obj.name}`,
        name: obj.name,
        size: obj.metadata?.size ?? null,
        updatedAt: obj.updated_at ?? null,
        usedByGiftDay: Number(folder.replace('day-', '')),
      })
    }
  }

  return results
}

export async function getAdminMediaUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(GIFTS_BUCKET).createSignedUrl(path, 60 * 10)
  if (error) return null
  return data?.signedUrl ?? null
}

// ---------------------------------------------------------------------------
// Site assets (background image, etc.) — not secret, under "site/", readable
// by anyone (see the storage policy in 0005_activity_and_site_assets.sql).
// ---------------------------------------------------------------------------

export async function uploadSiteImage(file: File): Promise<string> {
  const validationError = validateFile(file)
  if (validationError) throw new Error(validationError)

  const path = `site/${Date.now()}-${slugifyFileName(file.name)}`
  const { error } = await supabase.storage.from(GIFTS_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  if (error) throw error
  return path
}

export async function getSiteImageSignedUrl(path: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(GIFTS_BUCKET).createSignedUrl(path, 60 * 60 * 6)
  if (error) return null
  return data?.signedUrl ?? null
}
