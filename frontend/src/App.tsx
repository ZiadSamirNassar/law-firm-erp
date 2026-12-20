import { Navigate, Route, Routes } from 'react-router-dom'
import { LawFirmLayout } from './components/LawFirmLayout'
import { PortalLayout } from './components/PortalLayout'
import { PublicLayout } from './components/PublicLayout'
import { ProtectedRoute } from './guards/ProtectedRoute'
import { RoleGuard } from './guards/RoleGuard'
import ServerHealthPage from './pages/admin/ServerHealthPage'
import UsersPage from './pages/admin/UsersPage'
import AttendancePage from './pages/attendance/AttendancePage'
import LoginPage from './pages/auth/LoginPage'
import CasesPage from './pages/law-firm/CasesPage'
import ClientDetailPage from './pages/law-firm/ClientDetailPage'
import ClientsPage from './pages/law-firm/ClientsPage'
import CompaniesPage from './pages/law-firm/CompaniesPage'
import PoaDetailPage from './pages/law-firm/PoaDetailPage'
import PoasPage from './pages/law-firm/PoasPage'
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
          <Route path="/profile" element={<ProfilePage />} />

          <Route path="/law-firm" element={<LawFirmLayout />}>
            <Route index element={<Navigate to="clients" replace />} />
            <Route path="clients" element={<ClientsPage />} />
            <Route path="clients/:id" element={<ClientDetailPage />} />
            <Route path="poas" element={<PoasPage />} />
            <Route path="poas/:id" element={<PoaDetailPage />} />
            <Route path="cases" element={<CasesPage />} />
            <Route path="companies" element={<CompaniesPage />} />
          </Route>

          {/* Old placeholder routes now live under the Law Firm workspace. */}
          <Route path="/litigation" element={<Navigate to="/law-firm/cases" replace />} />
          <Route path="/corporate" element={<Navigate to="/law-firm/companies" replace />} />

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