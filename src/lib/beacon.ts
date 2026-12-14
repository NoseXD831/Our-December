const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Fire-and-forget RPC call meant for page unload / tab-hide moments, where a
 * normal supabase-js call can get cancelled before it leaves the browser.
 * `keepalive` tells the browser to let the request finish even after the
 * page is gone. Best-effort only — a closed tab or lost connection still
 * won't always get this out, which is why the admin side treats "last_seen"
 * recency as an approximation, never a guarantee.
 */
export function beaconRpc(fn: string, body: Record<string, unknown>): void {
  if (!url || !anonKey) return
  try {
    void fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      body: JSON.stringify(body),
      keepalive: true,
    })
  } catch {
    // ignored — best-effort
  }
}
