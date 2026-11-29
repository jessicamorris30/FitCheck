import { NavLink, Outlet } from 'react-router-dom'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

/** The admin area's header and tabs. The 2-step gate (AdminGate) sits in front of all of it. */
export default function AdminLayout() {
  useDocumentTitle('Admin')
  const tab = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1 text-sm font-medium ${isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">🔐 Admin</h1>
        <nav aria-label="Admin sections" className="flex rounded-lg bg-gray-100 p-1">
          <NavLink to="/admin/dashboard" className={tab}>
            Dashboard
          </NavLink>
          <NavLink to="/admin/users" className={tab}>
            Users
          </NavLink>
          <NavLink to="/admin/audit" className={tab}>
            Audit log
          </NavLink>
          <NavLink to="/admin/security" className={tab}>
            Security
          </NavLink>
        </nav>
      </header>
      <Outlet />
    </section>
  )
}
