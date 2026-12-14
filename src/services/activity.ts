import { supabase } from '@/lib/supabase'

export type ActivityEventType =
  | 'opened'
  | 'locked_attempt'
  | 'enter_calendar'
  | 'exit_calendar'
  | 'session_start'
  | 'heartbeat'
  | 'quiz_started'
  | 'quiz_finished'
  | 'quiz_answer'
  | 'question_asked'
  | 'question_answered_view'
  | 'entered_ask_questions'
  | 'entered_view_answers'
  | 'button_interaction'

export interface ActivityEvent {
  id: string
  day_number: number | null
  event_type: ActivityEventType
  created_at: string
  device_label: string | null
  location_label: string | null
  session_id: string | null
  description: string | null
}

export interface VisitSession {
  session_id: string
  first_seen_at: string
  last_seen_at: string
  ended_at: string | null
  device_label: string | null
  location_label: string | null
}

export async function adminFetchActivity(limit = 300): Promise<ActivityEvent[]> {
  const { data, error } = await supabase
    .from('activity_log')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data ?? []
}

export async function adminFetchSessions(limit = 100): Promise<VisitSession[]> {
  const { data, error } = await supabase
    .from('visit_sessions')
    .select('*')
    .order('last_seen_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data ?? []
}

// ---------------------------------------------------------------------------
// Public surface: append-only, through log_activity()/touch_session() — anon
// can never read activity_log or visit_sessions back, only write to them.
// ---------------------------------------------------------------------------

export async function logActivity(
  eventType: ActivityEventType,
  opts?: { dayNumber?: number; description?: string; sessionId?: string; device?: string | null; location?: string | null },
): Promise<void> {
  try {
    await supabase.rpc('log_activity', {
      p_event_type: eventType,
      p_day_number: opts?.dayNumber ?? null,
      p_description: opts?.description ?? null,
      p_session_id: opts?.sessionId ?? null,
      p_device: opts?.device ?? null,
      p_location: opts?.location ?? null,
    })
  } catch {
    // Activity logging is best-effort and must never break the visitor's
    // experience of the site.
  }
}

export async function touchSession(
  sessionId: string,
  opts?: { device?: string | null; location?: string | null; ended?: boolean },
): Promise<void> {
  try {
    await supabase.rpc('touch_session', {
      p_session_id: sessionId,
      p_device: opts?.device ?? null,
      p_location: opts?.location ?? null,
      p_ended: opts?.ended ?? false,
    })
  } catch {
    // Best-effort, same as logActivity.
  }
}
