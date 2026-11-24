import { supabase } from '@/lib/supabase'
import type { SiteSettings } from '@/types/gift'

export async function fetchSiteSettings(): Promise<SiteSettings | null> {
  const { data, error } = await supabase.from('site_settings').select('*').eq('id', true).maybeSingle()
  if (error) throw error
  return data
}

export async function updateSiteSettings(
  patch: Partial<Pick<SiteSettings, 'site_title' | 'site_subtitle' | 'intro_text' | 'calendar_start_date' | 'theme'>>,
): Promise<SiteSettings> {
  const { data, error } = await supabase.from('site_settings').update(patch).eq('id', true).select('*').single()
  if (error) throw error
  return data
}
