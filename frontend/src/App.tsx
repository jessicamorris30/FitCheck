import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AccountPage from './pages/AccountPage.tsx'
import CalendarPage from './pages/CalendarPage.tsx'
import AdminGate from './components/admin/AdminGate.tsx'
import AdminAuditPage from './pages/admin/AdminAuditPage.tsx'
import AdminDashboardPage from './pages/admin/AdminDashboardPage.tsx'
import AdminLayout from './pages/admin/AdminLayout.tsx'
import AdminSecurityPage from './pages/admin/AdminSecurityPage.tsx'
import AdminUserPage from './pages/admin/AdminUserPage.tsx'
import AdminUsersPage from './pages/admin/AdminUsersPage.tsx'
import AdminRoute from './routes/AdminRoute.tsx'
import Layout from './components/layout/Layout.tsx'
import ClothingDetailPage from './pages/ClothingDetailPage.tsx'
import FinishProfilePage from './pages/FinishProfilePage.tsx'
import HomePage from './pages/HomePage.tsx'
import ForgotPasswordPage from './pages/ForgotPasswordPage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import ResetPasswordPage from './pages/ResetPasswordPage.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import EditOutfitPage from './pages/EditOutfitPage.tsx'
import OutfitDetailPage from './pages/OutfitDetailPage.tsx'
import OutfitsPage from './pages/OutfitsPage.tsx'
import PlanPage from './pages/PlanPage.tsx'
import RegisterPage from './pages/RegisterPage.tsx'
import VerifyEmailPage from './pages/VerifyEmailPage.tsx'
import WardrobePage from './pages/WardrobePage.tsx'
import ProtectedRoute from './routes/ProtectedRoute.tsx'
import VersionTag from './components/layout/VersionTag.tsx'

// Development only: /dev/style shows the Phase 9 building blocks. `import.meta.env.DEV` is false in the
// live build, so this page (and its code) is left out of it entirely.
const StyleGuidePage = import.meta.env.DEV ? lazy(() => import('./pages/dev/StyleGuidePage.tsx')) : null

export default function App() {
  return (
    <>
      <AppRoutes />
      <VersionTag />
    </>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      {/* Public: the email link may be opened on a device where the user isn't logged in. */}
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route element={<ProtectedRoute />}>
        {/* Logged in, but without the navigation bar: nothing else is usable until it's done. */}
        <Route path="/finish-profile" element={<FinishProfilePage />} />
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="/wardrobe" element={<WardrobePage />} />
          <Route path="/wardrobe/:id" element={<ClothingDetailPage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/outfits" element={<OutfitsPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/outfits/:id" element={<OutfitDetailPage />} />
          <Route path="/outfits/:id/edit" element={<EditOutfitPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          {StyleGuidePage && (
            <Route
              path="/dev/style"
              element={
                <Suspense>
                  <StyleGuidePage />
                </Suspense>
              }
            />
          )}
          {/* Admin (Phase 8): not-an-admin sees "page not found"; then the 2-step gate. */}
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminGate />}>
              <Route element={<AdminLayout />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="users" element={<AdminUsersPage />} />
                <Route path="users/:id" element={<AdminUserPage />} />
                <Route path="audit" element={<AdminAuditPage />} />
                <Route path="security" element={<AdminSecurityPage />} />
              </Route>
            </Route>
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
