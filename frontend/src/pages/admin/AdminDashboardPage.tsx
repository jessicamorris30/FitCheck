import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getDashboard, type Dashboard } from '../../api/admin'
import { parseApiError } from '../../api/errors'
import AiSpendChart from '../../components/admin/AiSpendChart'
import { needsTwoStep, useAdminGate } from '../../components/admin/AdminGate'
import { usd } from '../../lib/money'
import { dateTime, timeAgo } from '../../lib/time'

/** A headline number with a short label (and an optional note underneath). */
function Stat({ value, label, note }: { value: string | number; label: string; note?: string }) {
  return (
    <div className="rounded-xl border border-gray-200 p-4">
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
      {note && <div className="mt-0.5 text-xs text-gray-500">{note}</div>}
    </div>
  )
}

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** /admin (dashboard): users, content, AI usage and estimated spend, system. */
export default function AdminDashboardPage() {
  const { relock } = useAdminGate()
  const [data, setData] = useState<Dashboard | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getDashboard()
      .then((d) => !cancelled && setData(d))
      .catch((err) => {
        if (cancelled) return
        if (needsTwoStep(err)) relock()
        else setError(parseApiError(err).message)
      })
    return () => {
      cancelled = true
    }
  }, [relock])

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    )
  }
  if (!data) return <div className="h-96 animate-pulse rounded-2xl bg-gray-100" aria-busy="true" />

  const { users, content, ai, system } = data
  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="users-heading" className="flex flex-col gap-3">
        <h2 id="users-heading" className="font-semibold">
          Users
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat value={users.total} label="Accounts" note={`${users.confirmed} confirmed · ${users.unconfirmed} not yet`} />
          <Stat value={users.newLast7Days} label="New this week" note={`${users.newLast30Days} in 30 days`} />
          <Stat value={users.activeLast7Days} label="Active this week" note={`${users.activeLast24Hours} today · ${users.activeLast30Days} in 30 days`} />
          <Stat value={users.frozen} label="Suspended" />
        </div>
      </section>

      <section aria-labelledby="ai-heading" className="flex flex-col gap-3">
        <h2 id="ai-heading" className="font-semibold">
          AI stylist
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat value={ai.requestsToday} label="Stylist requests today" note={`${usd(ai.costToday)} estimated`} />
          <Stat value={ai.requestsLast30Days} label="Stylist requests, 30 days" note={`+ ${ai.styleNotesLast30Days} style notes`} />
          <Stat value={usd(ai.costLast30Days)} label="Estimated spend, 30 days" />
          <Stat value={usd(ai.costAllTime)} label="Estimated spend, all time" note="since cost tracking began (v1.4)" />
        </div>
        <AiSpendChart days={data.aiByDay} />
        <div className="rounded-2xl border border-gray-200 p-5">
          <h3 className="font-semibold">Top AI users, 30 days</h3>
          {data.topAiUsers.length === 0 ? (
            <p className="mt-2 text-sm text-gray-500">Nobody has used the AI in the last 30 days.</p>
          ) : (
            <ol className="mt-2 flex flex-col divide-y divide-gray-100 text-sm">
              {data.topAiUsers.map((u) => (
                <li key={u.userId ?? 'deleted'} className="flex justify-between gap-3 py-2">
                  {u.userId ? (
                    <Link to={`/admin/users/${u.userId}`} className="truncate hover:underline">
                      {u.username ? `@${u.username}` : u.email}
                    </Link>
                  ) : (
                    <span className="text-gray-500">Deleted accounts</span>
                  )}
                  <span className="shrink-0 text-gray-600 tabular-nums">
                    {u.calls} {u.calls === 1 ? 'call' : 'calls'} · {usd(u.costUsd)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section aria-labelledby="content-heading" className="flex flex-col gap-3">
        <h2 id="content-heading" className="font-semibold">
          Content
        </h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat value={content.clothingItems} label="Clothes" />
          <Stat value={content.outfits} label="Outfits" />
          <Stat value={content.plannedOutfits} label="Calendar entries" />
          <Stat value={content.stylePhotos} label="Style photos" />
          <Stat value={content.usersWithStyle} label="Users with a style" />
        </div>
      </section>

      <section aria-labelledby="system-heading" className="rounded-2xl border border-gray-200 p-5">
        <h2 id="system-heading" className="font-semibold">
          System
        </h2>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-gray-500">AI model</dt>
          <dd>
            {ai.model} {ai.configured ? '· connected' : '· not configured (AI switched off)'}
          </dd>
          <dt className="text-gray-500">Running since</dt>
          <dd>
            {dateTime(system.startedAt)} ({timeAgo(system.startedAt)})
          </dd>
          <dt className="text-gray-500">Database size</dt>
          <dd>{megabytes(system.databaseSizeBytes)}</dd>
          <dt className="text-gray-500">Java</dt>
          <dd>{system.javaVersion}</dd>
        </dl>
      </section>
    </div>
  )
}
