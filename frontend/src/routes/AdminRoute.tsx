import { Outlet } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import NotFoundPage from '../pages/NotFoundPage'

/**
 * Wraps the admin pages. For anyone who isn't an admin it shows the ordinary "page not found",
 * matching what the server answers, so the admin area doesn't even appear to exist. (The server
 * enforces this on every request regardless; this only decides what the browser shows.)
 */
export default function AdminRoute() {
  const { user } = useAuth()
  return user?.admin ? <Outlet /> : <NotFoundPage />
}
