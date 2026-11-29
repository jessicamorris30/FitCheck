import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { ThemeChoice } from '../../context/ThemeContext'
import { useAuth } from '../../hooks/useAuth'
import { useTheme } from '../../hooks/useTheme'
import { UserIcon } from '../ui/icons'
import { ThemeIcon } from '../ui/ThemeToggle'
import { appVersion } from './VersionTag'

const THEMES: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/**
 * The person icon in the top-right corner. Opens a small panel: who's logged in, Account, Admin
 * (admins only), Light / Dark / System, Log out, and the app version.
 * Closes on a click outside, Escape (focus goes back to the icon) or moving to another page.
 */
export default function ProfileMenu() {
  const { user, logout } = useAuth()
  const { choice, setChoice } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const panelId = useId()
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  // Another page: close. (Comparing during render instead of an effect: no extra re-render.)
  const [path, setPath] = useState(location.pathname)
  if (path !== location.pathname) {
    setPath(location.pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ')
  const item = 'block rounded-xl px-3 py-2 text-left hover:bg-gray-100'

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Your profile"
        className="grid size-12 place-items-center rounded-full text-charcoal transition hover:bg-gray-100 lg:size-14"
      >
        <UserIcon size={40} className="lg:size-12" />
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute top-full right-0 z-40 mt-2 flex w-72 flex-col gap-1 rounded-2xl border border-gray-300 bg-white p-2 text-base shadow-lg"
        >
          <div className="border-b border-gray-200 px-3 pt-1 pb-3">
            <p className="truncate font-semibold">{fullName || user.email}</p>
            {user.username && <p className="truncate text-sm text-gray-600">@{user.username}</p>}
            {fullName && <p className="truncate text-sm text-gray-500">{user.email}</p>}
          </div>

          <Link to="/account" className={item}>
            Account
          </Link>
          {user.admin && (
            <Link to="/admin" className={item}>
              Admin
            </Link>
          )}

          <div className="px-3 py-2">
            <p id={`${panelId}-theme`} className="mb-1.5 text-sm text-gray-500">
              Appearance
            </p>
            <div role="group" aria-labelledby={`${panelId}-theme`} className="flex rounded-xl bg-gray-100 p-1">
              {THEMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setChoice(t.value)}
                  aria-pressed={choice === t.value}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 text-sm ${
                    choice === t.value ? 'bg-white font-semibold text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <ThemeIcon choice={t.value} className="size-4" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <button type="button" onClick={handleLogout} className={`${item} border-t border-gray-200 font-medium`}>
            Log out
          </button>
          <p className="px-3 pt-1 pb-1 text-xs text-gray-400">FitCheck {appVersion}</p>
        </div>
      )}
    </div>
  )
}
