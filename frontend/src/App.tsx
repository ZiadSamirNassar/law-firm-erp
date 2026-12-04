import { Navigate, Route, Routes } from 'react-router-dom'
import { PortalLayout } from './components/PortalLayout'
import { PublicLayout } from './components/PublicLayout'
import { ProtectedRoute } from './guards/ProtectedRoute'
import { RoleGuard } from './guards/RoleGuard'
import ServerHealthPage from './pages/admin/ServerHealthPage'
import UsersPage from './pages/admin/UsersPage'
import AttendancePage from './pages/attendance/AttendancePage'
import LoginPage from './pages/auth/LoginPage'
import CorporatePage from './pages/corporate/CorporatePage'
import LitigationPage from './pages/litigation/LitigationPage'
import PortalPage from './pages/portal/PortalPage'
import ProfilePage from './pages/profile/ProfilePage'

/** Application route table. */
export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<PortalLayout />}>
          <Route path="/portal" element={<PortalPage />} />
          <Route path="/litigation" element={<LitigationPage />} />
          <Route path="/corporate" element={<CorporatePage />} />
          <Route path="/profile" element={<ProfilePage />} />

          <Route element={<RoleGuard roles={['LAWYER', 'SECRETARY']} />}>
            <Route path="/attendance" element={<AttendancePage />} />
          </Route>

          <Route element={<RoleGuard roles={['ADMIN']} />}>
            <Route path="/admin/users" element={<UsersPage />} />
            <Route path="/admin/server-health" element={<ServerHealthPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/portal" replace />} />
    </Routes>
  )
}