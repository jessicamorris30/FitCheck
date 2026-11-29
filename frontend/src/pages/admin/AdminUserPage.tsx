import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  deleteUser,
  forcePasswordReset,
  freezeUser,
  getUser,
  resendConfirmation,
  signOutUser,
  unfreezeUser,
  type AdminUserDetail,
} from '../../api/admin'
import { parseApiError } from '../../api/errors'
import { needsTwoStep, useAdminGate } from '../../components/admin/AdminGate'
import ConfirmActionDialog, { type ConfirmAction } from '../../components/admin/ConfirmActionDialog'
import UserBadges, { displayName } from '../../components/admin/UserBadges'
import { useAuth } from '../../hooks/useAuth'
import { dateTime, timeAgo } from '../../lib/time'

/** Audit codes → words for the history list. */
const ACTIONS: Record<string, string> = {
  FREEZE: 'Suspended',
  UNFREEZE: 'Unsuspended',
  FORCE_PASSWORD_RESET: 'Password reset forced',
  SIGN_OUT_EVERYWHERE: 'Signed out everywhere',
  RESEND_CONFIRMATION: 'Confirmation email resent',
  DELETE_ACCOUNT: 'Account deleted',
  '2FA_ENABLED': '2-step login turned on',
  '2FA_DISABLED': '2-step login turned off',
  '2FA_BACKUP_CODE_USED': 'Backup code used',
  '2FA_BACKUP_CODES_RENEWED': 'New backup codes made',
}

/** /admin/users/:id: one account in full, its actions, and what admins have done to it. */
export default function AdminUserPage() {
  const { id = '' } = useParams()
  const { relock } = useAdminGate()
  const { user: me } = useAuth()
  const navigate = useNavigate()
  const [detail, setDetail] = useState<{ id: string; data: AdminUserDetail | null; error: string | null } | null>(null)
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getUser(id)
      .then((data) => !cancelled && setDetail({ id, data, error: null }))
      .catch((err) => {
        if (cancelled) return
        if (needsTwoStep(err)) relock()
        else setDetail({ id, data: null, error: parseApiError(err).message })
      })
    return () => {
      cancelled = true
    }
  }, [id, relock])

  const current = detail?.id === id ? detail : null
  const back = (
    <Link to="/admin/users" className="text-sm text-gray-500 hover:text-gray-900">
      ← All users
    </Link>
  )

  if (!current) return <div className="h-64 animate-pulse rounded-xl bg-gray-100" aria-busy="true" />
  if (!current.data) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {current.error}
        </p>
      </div>
    )
  }

  const { user, activeSessions, history } = current.data
  const isMe = me?.id === user.id

  /** Runs an action; a "code needed again" answer sends the admin back to the code screen. */
  function act(action: () => Promise<AdminUserDetail>, done: string) {
    return async () => {
      try {
        const updated = await action()
        setDetail({ id, data: updated, error: null })
        setNotice(done)
      } catch (err) {
        if (needsTwoStep(err)) relock()
        throw err
      }
    }
  }

  const buttons: { label: string; danger?: boolean; show: boolean; action: ConfirmAction }[] = [
    {
      label: 'Suspend',
      danger: true,
      show: !user.frozen,
      action: {
        title: `Suspend ${displayName(user)}?`,
        description:
          "They're logged out of every device straight away and can't log back in until you unsuspend them. They'll get an email saying their account is suspended (without your reason).",
        confirmLabel: 'Suspend account',
        danger: true,
        needsPassword: true,
        needsReason: true,
        run: ({ password, reason }) => act(() => freezeUser(user.id, reason, password), 'Account suspended ✓')(),
      },
    },
    {
      label: 'Unsuspend',
      show: user.frozen,
      action: {
        title: `Unsuspend ${displayName(user)}?`,
        description: "They can log in again as normal. They'll get an email saying their account is active again.",
        confirmLabel: 'Unsuspend',
        run: () => act(() => unfreezeUser(user.id), 'Account active again ✓')(),
      },
    },
    {
      label: 'Force password reset',
      show: true,
      action: {
        title: `Force a password reset for ${displayName(user)}?`,
        description:
          "Their current password stops working now and they're signed out of every device. They'll get an email with a link to choose a new password.",
        confirmLabel: 'Reset password',
        danger: true,
        needsPassword: true,
        run: ({ password }) => act(() => forcePasswordReset(user.id, password), 'Password reset; email sent ✓')(),
      },
    },
    {
      label: 'Sign out everywhere',
      show: activeSessions > 0,
      action: {
        title: `Sign ${displayName(user)} out everywhere?`,
        description: `Ends their ${activeSessions} active session(s). Each device has to log in again within 15 minutes. Their password doesn't change.`,
        confirmLabel: 'Sign out',
        run: () => act(() => signOutUser(user.id), 'Signed out everywhere ✓')(),
      },
    },
    {
      label: 'Resend confirmation email',
      show: !user.emailVerified,
      action: {
        title: 'Resend the confirmation email?',
        description: `Sends the "confirm your email" link to ${user.email} again.`,
        confirmLabel: 'Send',
        run: () => act(() => resendConfirmation(user.id), 'Confirmation email sent ✓')(),
      },
    },
    {
      label: 'Delete account',
      danger: true,
      show: true,
      action: {
        title: `Delete ${displayName(user)}'s account?`,
        description: `This permanently deletes the account and everything in it: ${user.clothingItems} clothes and their photos, ${user.outfits} outfits, ${user.plannedOutfits} calendar entries and ${user.stylePhotos} style photos. It can't be undone. They'll get an email saying their account was deleted.`,
        confirmLabel: 'Delete permanently',
        danger: true,
        needsPassword: true,
        run: async ({ password }) => {
          try {
            await deleteUser(user.id, password)
            navigate('/admin/users', { replace: true })
          } catch (err) {
            if (needsTwoStep(err)) relock()
            throw err
          }
        },
      },
    },
  ]

  const facts: [string, string][] = [
    ['Email', user.email + (user.emailVerified ? ' (confirmed)' : ' (not confirmed)')],
    ['Username', user.username ? `@${user.username}` : 'not set yet'],
    ['Joined', dateTime(user.createdAt)],
    ['Last login', user.lastLoginAt ? `${dateTime(user.lastLoginAt)} (${timeAgo(user.lastLoginAt)})` : 'never'],
    ['Last active', user.lastActiveAt ? `${dateTime(user.lastActiveAt)} (${timeAgo(user.lastActiveAt)})` : 'never'],
    ['Signed in on', `${activeSessions} device(s)`],
    ['Theme', user.theme ?? 'device setting'],
  ]
  const counts: [string, number][] = [
    ['Clothes', user.clothingItems],
    ['Outfits', user.outfits],
    ['Calendar entries', user.plannedOutfits],
    ['Style photos', user.stylePhotos],
    ['AI requests today', user.aiRequestsToday],
    ['AI requests in total', user.aiRequestsTotal],
  ]

  return (
    <div className="flex flex-col gap-6">
      {back}
      <header className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">{displayName(user)}</h2>
        <UserBadges user={user} />
        {user.frozen && (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            Suspended {timeAgo(user.frozenAt)}: “{user.frozenReason}”
          </p>
        )}
      </header>

      {notice && (
        <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">
          {notice}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <section aria-label="Details" className="rounded-2xl border border-gray-200 p-5">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-gray-500">{label}</dt>
                <dd className="break-all">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section aria-label="Counts" className="grid grid-cols-2 gap-3 rounded-2xl border border-gray-200 p-5 sm:grid-cols-3">
          {counts.map(([label, value]) => (
            <div key={label}>
              <div className="text-2xl font-semibold tabular-nums">{value}</div>
              <div className="text-xs text-gray-500">{label}</div>
            </div>
          ))}
        </section>
      </div>

      <section aria-labelledby="actions-heading" className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-5">
        <h3 id="actions-heading" className="font-semibold">
          Actions
        </h3>
        {isMe ? (
          <p className="text-sm text-gray-500">
            This is your own account. To protect you from locking yourself out, use your Account page instead.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {buttons
              .filter((b) => b.show)
              .map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => {
                    setNotice(null)
                    setConfirm(b.action)
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                    b.danger ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {b.label}
                </button>
              ))}
          </div>
        )}
      </section>

      <section aria-labelledby="history-heading" className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-5">
        <h3 id="history-heading" className="font-semibold">
          Admin history
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-gray-500">No admin actions on this account.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-100 text-sm">
            {history.map((h) => (
              <li key={h.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>
                  <span className="font-medium">{ACTIONS[h.action] ?? h.action}</span>
                  {h.details && <span className="text-gray-500"> · {h.details}</span>}
                </span>
                <span className="text-xs text-gray-500" title={dateTime(h.createdAt)}>
                  {h.adminEmail} · {timeAgo(h.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {confirm && <ConfirmActionDialog action={confirm} onClose={() => setConfirm(null)} />}
    </div>
  )
}
