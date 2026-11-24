import { supabase } from '@/lib/supabase'

export interface ActivityEvent {
  id: string
  day_number: number
  event_type: 'opened' | 'locked_attempt'
  created_at: string
  device_label: string | null
  location_label: string | null
}

export async function adminFetchActivity(limit = 200): Promise<ActivityEvent[]> {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data ?? []
}
