import type { AdminUser } from '../../api/admin'

/** Small status labels for an account: Admin, Frozen, Unconfirmed, 2-step, Profile incomplete. */
export default function UserBadges({ user }: { user: AdminUser }) {
  const badge = 'rounded-full px-2 py-0.5 text-xs font-medium'
  return (
    <span className="flex flex-wrap gap-1">
      {user.admin && <span className={`${badge} bg-violet-100 text-violet-900`}>Admin</span>}
      {user.frozen && <span className={`${badge} bg-red-100 text-red-800`}>Frozen</span>}
      {!user.emailVerified && <span className={`${badge} bg-amber-50 text-amber-800`}>Unconfirmed</span>}
      {user.twoStepEnabled && <span className={`${badge} bg-gray-100 text-gray-700`}>2-step</span>}
      {!user.profileComplete && <span className={`${badge} bg-gray-100 text-gray-500`}>No username yet</span>}
    </span>
  )
}

/** "Jessica Morris" / "@jess" / the email, whichever exists. */
// oxlint-disable-next-line react/only-export-components
export function displayName(user: AdminUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ')
  return name || (user.username ? `@${user.username}` : user.email)
}
