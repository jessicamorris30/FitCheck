import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { listUsers, type AdminUser, type Page, type UserFilter, type UserSort } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import { needsTwoStep, useAdminGate } from '../../components/admin/AdminGate'
import UserBadges, { displayName } from '../../components/admin/UserBadges'
import { timeAgo } from '../../lib/time'

const FILTERS: { value: UserFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'frozen', label: 'Frozen' },
  { value: 'unconfirmed', label: 'Unconfirmed' },
]
const SORTS: { value: UserSort; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'active', label: 'Recently active' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'email', label: 'Email A–Z' },
]

/**
 * /admin/users: every account, with search, filters, sorting and pages. The search, filter, sort
 * and page live in the address, so Back and reloading keep your place.
 */
export default function AdminUsersPage() {
  const { relock } = useAdminGate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const filter = (params.get('filter') as UserFilter) || 'all'
  const sort = (params.get('sort') as UserSort) || 'newest'
  const page = Math.max(0, Number(params.get('page') ?? 0) || 0)
  const query = JSON.stringify({ q, filter, sort, page })

  const [searchBox, setSearchBox] = useState(q)
  const [result, setResult] = useState<{ query: string; page: Page<AdminUser> | null; error: string | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    listUsers({ q: q || undefined, filter, sort, page })
      .then((p) => !cancelled && setResult({ query, page: p, error: null }))
      .catch((err) => {
        if (cancelled) return
        if (needsTwoStep(err)) relock()
        else setResult({ query, page: null, error: parseApiError(err).message })
      })
    return () => {
      cancelled = true
    }
  }, [query, q, filter, sort, page, relock])

  const current = result?.query === query ? result : null

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value === '' || (key === 'filter' && value === 'all') || (key === 'sort' && value === 'newest') || (key === 'page' && value === '0')) {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    }
    setParams(next)
  }

  return (
    <div className="flex flex-col gap-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          update({ q: searchBox.trim(), page: '0' })
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-sm">
          <span className="font-medium text-gray-700">Search</span>
          <input
            type="search"
            value={searchBox}
            onChange={(e) => setSearchBox(e.target.value)}
            placeholder="Name, username or email"
            className="rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-gray-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-gray-700">Show</span>
          <select
            value={filter}
            onChange={(e) => update({ filter: e.target.value, page: '0' })}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
          >
            {FILTERS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-gray-700">Sort</span>
          <select
            value={sort}
            onChange={(e) => update({ sort: e.target.value, page: '0' })}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700">
          Search
        </button>
      </form>

      {current?.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {current.error}
        </p>
      )}

      {!current && <div className="h-64 animate-pulse rounded-xl bg-gray-100" aria-busy="true" />}

      {current?.page && (
        <>
          <p className="text-sm text-gray-500" aria-live="polite">
            {current.page.totalItems} {current.page.totalItems === 1 ? 'account' : 'accounts'}
            {q && ` matching “${q}”`}
          </p>

          {current.page.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">No accounts here.</p>
          ) : (
            <>
              {/* Desktop: a table */}
              <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                    <tr>
                      <th className="px-4 py-2 font-medium">Account</th>
                      <th className="px-4 py-2 font-medium">Joined</th>
                      <th className="px-4 py-2 font-medium">Last active</th>
                      <th className="px-4 py-2 text-right font-medium">Clothes</th>
                      <th className="px-4 py-2 text-right font-medium">Outfits</th>
                      <th className="px-4 py-2 text-right font-medium">AI today / total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {current.page.items.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <Link to={`/admin/users/${u.id}`} className="font-medium hover:underline">
                            {displayName(u)}
                          </Link>
                          <div className="text-xs text-gray-500">
                            {u.username && `@${u.username} · `}
                            {u.email}
                          </div>
                          <div className="mt-1">
                            <UserBadges user={u} />
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-gray-600">{timeAgo(u.createdAt)}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-gray-600">{timeAgo(u.lastActiveAt)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{u.clothingItems}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{u.outfits}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {u.aiRequestsToday} / {u.aiRequestsTotal}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Phone: cards */}
              <ul className="flex flex-col gap-3 md:hidden">
                {current.page.items.map((u) => (
                  <li key={u.id}>
                    <Link to={`/admin/users/${u.id}`} className="flex flex-col gap-1 rounded-xl border border-gray-200 p-4">
                      <span className="font-medium">{displayName(u)}</span>
                      <span className="text-xs break-all text-gray-500">
                        {u.username && `@${u.username} · `}
                        {u.email}
                      </span>
                      <UserBadges user={u} />
                      <span className="mt-1 text-xs text-gray-500">
                        Joined {timeAgo(u.createdAt)} · active {timeAgo(u.lastActiveAt)} · {u.clothingItems} clothes ·{' '}
                        {u.outfits} outfits · AI {u.aiRequestsToday}/{u.aiRequestsTotal}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          {current.page.totalPages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between gap-3 text-sm">
              <button
                type="button"
                onClick={() => update({ page: String(page - 1) })}
                disabled={page === 0}
                className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50 disabled:opacity-40"
              >
                ← Previous
              </button>
              <span className="text-gray-500">
                Page {page + 1} of {current.page.totalPages}
              </span>
              <button
                type="button"
                onClick={() => update({ page: String(page + 1) })}
                disabled={page + 1 >= current.page.totalPages}
                className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50 disabled:opacity-40"
              >
                Next →
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
