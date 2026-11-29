import { useState } from 'react'
import type { AiDay } from '../../api/admin'
import { usd } from '../../lib/money'

const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })

/**
 * Estimated AI spend per day, last 30 days: one series, so no legend (the title names it).
 * Thin bars from one baseline with a 2px gap and 4px rounded tops, a recessive grid, a hover /
 * focus readout per day, and the same numbers as a table (for screen readers, or on request).
 * Colour: --chart-ai, validated for both themes (see index.css).
 */
export default function AiSpendChart({ days }: { days: AiDay[] }) {
  const [active, setActive] = useState<number | null>(null)
  const [asTable, setAsTable] = useState(false)
  const max = Math.max(...days.map((d) => d.costUsd), 0)
  // A "nice" top for the scale: 1, 2 or 5 × a power of ten, at or above the highest day.
  const top = max === 0 ? 1 : niceCeil(max)
  const shown = active ?? days.length - 1
  const day = days[shown]

  return (
    <section aria-labelledby="spend-heading" className="flex flex-col gap-3 rounded-2xl border border-gray-200 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="spend-heading" className="font-semibold">
            Estimated AI spend per day
          </h3>
          <p className="text-xs text-gray-500">Last 30 days (UTC). An estimate from token counts; the Claude Console has the bill.</p>
        </div>
        <button
          type="button"
          onClick={() => setAsTable((t) => !t)}
          className="rounded-lg border border-gray-300 px-2.5 py-1 text-xs font-medium hover:bg-gray-50"
        >
          {asTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {asTable ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-white text-xs text-gray-500">
              <tr>
                <th className="py-1 font-medium">Day</th>
                <th className="py-1 text-right font-medium">Stylist</th>
                <th className="py-1 text-right font-medium">Style notes</th>
                <th className="py-1 text-right font-medium">Est. cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[...days].reverse().map((d) => (
                <tr key={d.date}>
                  <td className="py-1">{dayLabel(d.date)}</td>
                  <td className="py-1 text-right tabular-nums">{d.suggestions}</td>
                  <td className="py-1 text-right tabular-nums">{d.styleNotes}</td>
                  <td className="py-1 text-right tabular-nums">{usd(d.costUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {/* The readout: the hovered / focused day, or today. */}
          <p className="text-sm" aria-live="polite">
            <span className="font-medium">{dayLabel(day.date)}</span>
            <span className="text-gray-500">
              {' '}
              · {day.suggestions} stylist {day.suggestions === 1 ? 'request' : 'requests'} · {day.styleNotes} style {day.styleNotes === 1 ? 'note' : 'notes'} ·{' '}
            </span>
            <span className="font-medium tabular-nums">{usd(day.costUsd)}</span>
          </p>

          <div className="flex gap-2">
            {/* Recessive y-axis: the top and the middle of the scale. */}
            <div className="flex h-40 flex-col justify-between text-right text-[11px] text-gray-500 tabular-nums" aria-hidden="true">
              <span>{usd(top)}</span>
              <span>{usd(top / 2)}</span>
              <span>$0</span>
            </div>
            <div className="relative flex-1">
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
                <div className="border-t border-gray-100" />
                <div className="border-t border-gray-100" />
                <div className="border-t border-gray-300" />
              </div>
              {/* Each day is a full-height hit target (bigger than its bar), focusable by keyboard. */}
              <div className="relative flex h-40 items-end gap-[2px]" role="list" aria-label="Estimated AI spend per day">
                {days.map((d, i) => (
                  <button
                    key={d.date}
                    type="button"
                    role="listitem"
                    aria-label={`${dayLabel(d.date)}: ${usd(d.costUsd)}, ${d.suggestions} stylist requests, ${d.styleNotes} style notes`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="flex h-full flex-1 items-end rounded-t-[4px] outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
                  >
                    <span
                      className="block w-full rounded-t-[4px] transition-opacity"
                      style={{
                        height: d.costUsd > 0 ? `max(2px, ${(d.costUsd / top) * 100}%)` : 0,
                        background: 'var(--chart-ai)',
                        opacity: active === null || active === i ? 1 : 0.45,
                      }}
                    />
                  </button>
                ))}
              </div>
              <div className="mt-1 flex justify-between text-[11px] text-gray-500" aria-hidden="true">
                <span>{dayLabel(days[0].date)}</span>
                <span>{dayLabel(days[Math.floor(days.length / 2)].date)}</span>
                <span>Today</span>
              </div>
            </div>
          </div>
          {max === 0 && <p className="text-sm text-gray-500">No AI requests in the last 30 days.</p>}
        </>
      )}
    </section>
  )
}

function niceCeil(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value))
  for (const step of [1, 2, 5, 10]) {
    if (step * power >= value) return step * power
  }
  return 10 * power
}
