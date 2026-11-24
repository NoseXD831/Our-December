import { adminFetchAllGiftsWithItems } from '@/services/gifts'
import { fetchSiteSettings } from '@/services/settings'

/**
 * Builds and downloads a JSON snapshot of everything configurable: site
 * settings, all 24 gifts, and their content items. Media files themselves are
 * NOT included — only their storage paths — so this stays small and has
 * nothing to do with re-uploading files, just rebuilding the text/config side
 * fast if something ever goes wrong in Supabase.
 */
export async function exportBackup(): Promise<void> {
  const [settings, giftsWithItems] = await Promise.all([fetchSiteSettings(), adminFetchAllGiftsWithItems()])

  const payload = {
    exported_at: new Date().toISOString(),
    site_settings: settings,
    gifts: giftsWithItems.map(({ gift, items }) => ({ ...gift, items })),
  }

  const json = JSON.stringify(payload, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const date = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `backup-calendario-${date}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
