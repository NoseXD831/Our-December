import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Helmet } from '@/components/admin/Helmet'
import { useAuth } from '@/hooks/useAuth'
import { ToastProvider } from '@/hooks/useToast'
import AdminLayout from '@/layouts/AdminLayout'
import LoginPage from '@/pages/admin/LoginPage'
import DashboardPage from '@/pages/admin/DashboardPage'
import GiftEditorPage from '@/pages/admin/GiftEditorPage'
import MediaPage from '@/pages/admin/MediaPage'
import ActivityPage from '@/pages/admin/ActivityPage'
import SettingsPage from '@/pages/admin/SettingsPage'
import PreviewCalendarPage from '@/pages/admin/PreviewCalendarPage'
import Day7AdminPage from '@/pages/admin/Day7AdminPage'

export default function AdminApp() {
  const { session, loading } = useAuth()
  const location = useLocation()

  return (
    <>
      <Helmet />
      {loading ? (
        <AdminSplash />
      ) : !session ? (
        <LoginPage />
      ) : (
        <ToastProvider>
          <AdminLayout>
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/regalos/:day" element={<GiftEditorPage />} />
              <Route path="/media" element={<MediaPage />} />
              <Route path="/actividad" element={<ActivityPage />} />
              <Route path="/configuracion" element={<SettingsPage />} />
              <Route path="/vista-previa" element={<PreviewCalendarPage />} />
              <Route path="/dia-7" element={<Day7AdminPage />} />
              <Route path="*" element={<Navigate to="." replace state={{ from: location }} />} />
            </Routes>
          </AdminLayout>
        </ToastProvider>
      )}
    </>
  )
}

function AdminSplash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-900 text-ink-300">
      <p className="text-sm">Verificando sesión…</p>
    </div>
  )
}
