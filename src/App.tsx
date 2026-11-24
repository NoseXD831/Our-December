import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'
import PublicCalendarPage from '@/pages/PublicCalendarPage'

// The admin panel is code-split into its own chunk and only ever reached by
// its configured, unlisted path — nothing in the public bundle links to it.
const AdminApp = lazy(() => import('@/pages/admin/AdminApp'))

const ADMIN_ROUTE = (import.meta.env.VITE_ADMIN_ROUTE || '').replace(/^\/+|\/+$/g, '')

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<PublicCalendarPage />} />
          {ADMIN_ROUTE ? (
            <Route
              path={`/${ADMIN_ROUTE}/*`}
              element={
                <Suspense fallback={<AdminFallback />}>
                  <AdminApp />
                </Suspense>
              }
            />
          ) : null}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-900 text-ink-200">
      <p className="text-sm">Cargando panel…</p>
    </div>
  )
}
