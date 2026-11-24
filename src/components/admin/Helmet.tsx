import { useEffect } from 'react'

/**
 * Minimal inline "helmet": sets noindex/nofollow for the admin panel without
 * pulling in react-helmet. These meta tags are a courtesy for crawlers only —
 * the real protection is Supabase Auth + RLS, never this tag.
 */
export function Helmet() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow, noarchive'
    document.head.appendChild(meta)
    const prevTitle = document.title
    document.title = 'Panel'
    return () => {
      document.head.removeChild(meta)
      document.title = prevTitle
    }
  }, [])
  return null
}
