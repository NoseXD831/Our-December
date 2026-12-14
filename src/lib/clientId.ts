const KEY = 'nd_client_id'

/**
 * A random id persisted in this browser's localStorage, used only to let the
 * public site remember things across reloads without any login: Day 7 quiz
 * progress and which browser is "visiting" for the activity log. Never tied
 * to a real identity.
 */
export function getClientId(): string {
  try {
    let id = window.localStorage.getItem(KEY)
    if (!id) {
      id = crypto.randomUUID()
      window.localStorage.setItem(KEY, id)
    }
    return id
  } catch {
    // localStorage unavailable (private mode, etc.) — fall back to a
    // per-page-load id; progress just won't survive a reload this time.
    return `volatile-${Math.random().toString(36).slice(2)}`
  }
}
