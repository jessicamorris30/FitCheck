import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getAuditLog, type AuditEntry, type Page } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import { needsTwoStep, useAdminGate } from '../../components/admin/AdminGate'
import { ACTIONS } from '../../components/admin/auditActions'
import { dateTime, timeAgo } from '../../lib/time'

/** /admin/audit: every admin action (who did what, to whom, when), newest first. */
export default function AdminAuditPage() {
  const { relock } = useAdminGate()
  const [params, setParams] = useSearchParams()
  const page = Math.max(0, Number(params.get('page') ?? 0) || 0)
  const [result, setResult] = useState<{ page: number; data: Page<AuditEntry> | null; error: string | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    getAuditLog(page)
      .then((data) => !cancelled && setResult({ page, data, error: null }))
      .catch((err) => {
        if (cancelled) return
        if (needsTwoStep(err)) relock()
        else setResult({ page, data: null, error: parseApiError(err).message })
      })
    return () => {
      cancelled = true
    }
  }, [page, relock])

  const current = result?.page === page ? result : null
  if (!current) return <div className="h-64 animate-pulse rounded-xl bg-gray-100" aria-busy="true" />
  if (!current.data) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {current.error}
      </p>
    )
  }
  const { items, totalPages, totalItems } = current.data

  return (
    <section className="flex flex-col gap-4">
      <p className="text-sm text-gray-500">
        {totalItems} admin {totalItems === 1 ? 'action' : 'actions'} recorded. Entries are kept even after an account is
        deleted.
      </p>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-gray-500">Nothing yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-gray-100 rounded-2xl border border-gray-200 text-sm">
          {items.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3">
              <span>
                <span className="font-medium">{ACTIONS[e.action] ?? e.action}</span>
                {e.targetEmail && <span className="text-gray-600"> · {e.targetEmail}</span>}
                {e.details && <span className="text-gray-500"> · {e.details}</span>}
              </span>
              <span className="text-xs text-gray-500" title={dateTime(e.createdAt)}>
                by {e.adminEmail} · {timeAgo(e.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => setParams(page - 1 > 0 ? { page: String(page - 1) } : {})}
            disabled={page === 0}
            className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50 disabled:opacity-40"
          >
            ← Newer
          </button>
          <span className="text-gray-500">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setParams({ page: String(page + 1) })}
            disabled={page + 1 >= totalPages}
            className="rounded-lg border border-gray-300 px-3 py-1.5 hover:bg-gray-50 disabled:opacity-40"
          >
            Older →
          </button>
        </nav>
      )}
    </section>
  )
}
