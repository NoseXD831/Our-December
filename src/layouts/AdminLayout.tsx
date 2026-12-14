import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

const ADMIN_ROUTE = (import.meta.env.VITE_ADMIN_ROUTE || '').replace(/^\/+|\/+$/g, '')
const base = `/${ADMIN_ROUTE}`

const NAV = [
  { to: base, label: 'Dashboard', end: true },
  { to: `${base}/media`, label: 'Media' },
  { to: `${base}/vista-previa`, label: 'Vista previa' },
  { to: `${base}/dia-7`, label: 'Día 7' },
  { to: `${base}/actividad`, label: 'Actividad' },
  { to: `${base}/configuracion`, label: 'Configuración' },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { signOut } = useAuth()

  return (
    <div className="min-h-screen bg-ink-900 text-ink-50">
      <div className="flex min-h-screen flex-col sm:flex-row">
        <aside className="flex items-center justify-between border-b border-ink-700 bg-ink-800/60 px-4 py-3 sm:w-56 sm:flex-col sm:items-stretch sm:justify-start sm:border-b-0 sm:border-r sm:px-4 sm:py-6">
          <div className="mb-0 font-display text-lg text-gold-300 sm:mb-6">Panel</div>
          <nav className="flex gap-1 sm:flex-col">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-gold-500/15 text-gold-300' : 'text-ink-300 hover:bg-ink-700/60',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={() => signOut()}
            className="mt-0 rounded-lg px-3 py-2 text-left text-sm font-medium text-ink-400 hover:bg-ink-700/60 sm:mt-auto"
          >
            Cerrar sesión
          </button>
        </aside>

        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  )
}
