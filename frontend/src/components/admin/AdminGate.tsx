import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { getTwoStepStatus, NEEDS_CODE, NEEDS_SETUP, type TwoStepStatus } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import TwoStepCode from './TwoStepCode'
import TwoStepSetup from './TwoStepSetup'

interface AdminGateValue {
  status: TwoStepStatus
  /** Call when an admin request says the code is needed again (the 8-hour pass ran out). */
  relock: () => void
  /** Re-reads the 2-step status (e.g. after making new backup codes). */
  refresh: () => Promise<void>
}

const AdminGateContext = createContext<AdminGateValue | null>(null)

// oxlint-disable-next-line react/only-export-components
export function useAdminGate(): AdminGateValue {
  const value = useContext(AdminGateContext)
  if (!value) throw new Error('useAdminGate must be used inside <AdminGate>')
  return value
}

/**
 * True if an admin request failed only because the 2-step code is needed (again). Pages call
 * relock() then, and the gate shows the code screen instead of an error.
 */
// oxlint-disable-next-line react/only-export-components
export function needsTwoStep(err: unknown): boolean {
  const { status, message } = parseApiError(err)
  return status === 403 && (message === NEEDS_CODE || message === NEEDS_SETUP)
}

/**
 * Stands in front of every admin page: first-time setup (QR code), or the 6-digit code, then the
 * admin pages themselves. The server enforces all of this anyway; this is just the friendly part.
 */
export default function AdminGate() {
  const [status, setStatus] = useState<TwoStepStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setStatus(await getTwoStepStatus())
      setError(null)
    } catch (err) {
      setError(parseApiError(err).message)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getTwoStepStatus()
      .then((s) => !cancelled && setStatus(s))
      .catch((err) => !cancelled && setError(parseApiError(err).message))
    return () => {
      cancelled = true
    }
  }, [])

  const relock = useCallback(() => setStatus((s) => (s ? { ...s, unlocked: false } : s)), [])

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    )
  }
  if (!status) {
    return <div className="h-48 animate-pulse rounded-2xl bg-gray-100" aria-busy="true" />
  }
  if (!status.enabled) {
    return <TwoStepSetup onDone={refresh} />
  }
  if (!status.unlocked) {
    return <TwoStepCode onUnlocked={refresh} />
  }
  return (
    <AdminGateContext.Provider value={{ status, relock, refresh }}>
      <Outlet />
    </AdminGateContext.Provider>
  )
}
