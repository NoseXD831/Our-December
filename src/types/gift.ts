export type GiftItemType = 'text' | 'image' | 'gif' | 'video' | 'audio' | 'link' | 'song' | 'letter'

export type GiftStatus = 'UNCONFIGURED' | 'LOCKED' | 'AVAILABLE' | 'OPENED'

export interface GiftItem {
  id: string
  gift_id: string
  type: GiftItemType
  content: string | null
  media_path: string | null
  /** Only used by type "song": path to the cover art image. */
  cover_path: string | null
  media_url?: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface GiftItemDraft {
  id?: string
  type: GiftItemType
  content: string
  media_path: string | null
  cover_path: string | null
  sort_order: number
}

/** Metadata-only row, safe to show for any day regardless of unlock state. */
export interface GiftMeta {
  id: string
  day_number: number
  title: string | null
  enabled: boolean
  unlock_at: string
  is_configured: boolean
  opened_at: string | null
}

/** Full row, only ever fetched for a day that is already unlocked. */
export interface GiftFull extends GiftMeta {
  description: string | null
  created_at: string
  updated_at: string
  items: GiftItem[]
  /** Optional heart reaction, toggled by whoever views the (unlocked) gift. */
  liked: boolean
}

/** Visual/appearance config for the public page's intro, stored as JSON in site_settings.theme. */
export interface SiteTheme {
  /** Shown as "Tienes un regalo de {giverName}" on the welcome screen, when set. */
  giverName?: string
  /** Subtitle shown ONLY on the welcome screen, independent of site_subtitle (used by the calendar page). */
  welcomeSubtitle?: string
  bgColor?: string
  /** Storage path (under "site/") for a custom background image, if uploaded. */
  bgImagePath?: string | null
  showDecorations?: boolean
  /** How wide the calendar grid is allowed to grow on larger screens (desktop/laptop). Mobile is unaffected. */
  desktopTileScale?: 'normal' | 'large' | 'xlarge'
  /** Custom hex colors the 24 day tiles cycle through. Falls back to DEFAULT_TILE_COLORS when unset/empty. */
  tileColors?: string[]
}

export interface SiteSettings {
  id: string
  site_title: string
  site_subtitle: string
  intro_text: string | null
  calendar_start_date: string
  theme: SiteTheme
  updated_at: string
}
