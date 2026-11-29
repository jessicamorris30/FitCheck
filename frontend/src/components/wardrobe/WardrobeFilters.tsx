import type { ReactNode } from 'react'
import { SORTS, type WardrobeQuery } from '../../lib/wardrobeFilters'
import Chip from '../ui/Chip'

interface WardrobeFiltersProps {
  id: string
  query: WardrobeQuery
  /** The colours and tags that exist in this wardrobe. */
  options: { colors: string[]; tags: string[] }
  onChange: (query: WardrobeQuery) => void
}

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value])

/** The panel under the search bar (the funnel opens it): colours, tags and sort order. */
export default function WardrobeFilters({ id, query, options, onChange }: WardrobeFiltersProps) {
  const anyOn = query.colors.length > 0 || query.tags.length > 0 || query.sort !== 'newest'

  return (
    <div id={id} className="flex flex-col gap-4 rounded-[1.75rem] border border-gray-300 p-4 sm:p-5">
      <Group label="Colour">
        {options.colors.length === 0 ? (
          <Empty>Add a colour to your clothes to filter by it.</Empty>
        ) : (
          options.colors.map((c) => (
            <Chip key={c} selected={query.colors.includes(c)} onClick={() => onChange({ ...query, colors: toggle(query.colors, c) })}>
              {c}
            </Chip>
          ))
        )}
      </Group>
      <Group label="Tags">
        {options.tags.length === 0 ? (
          <Empty>Add tags to your clothes (like "work" or "summer") to filter by them.</Empty>
        ) : (
          options.tags.map((t) => (
            <Chip key={t} selected={query.tags.includes(t)} onClick={() => onChange({ ...query, tags: toggle(query.tags, t) })}>
              {t}
            </Chip>
          ))
        )}
      </Group>
      <Group label="Sort">
        {SORTS.map((s) => (
          <Chip key={s.value} selected={query.sort === s.value} onClick={() => onChange({ ...query, sort: s.value })}>
            {s.label}
          </Chip>
        ))}
      </Group>
      {anyOn && (
        <button
          type="button"
          onClick={() => onChange({ ...query, colors: [], tags: [], sort: 'newest' })}
          className="self-start font-medium underline underline-offset-4 hover:text-gray-600"
        >
          Clear filters
        </button>
      )}
    </div>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-gray-600">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-gray-500">{children}</p>
}
