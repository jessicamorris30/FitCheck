import { useId } from 'react'
import { FilterIcon, SearchIcon } from './icons'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  /** What's being searched, for screen readers (e.g. "Search your wardrobe"). */
  label: string
  placeholder?: string
  /** Shows the funnel button on the right when given. */
  onFilterClick?: () => void
  /** How many filters are on (a small badge on the funnel), 0 for none. */
  activeFilters?: number
  filtersOpen?: boolean
}

/** The rounded search field with a magnifier on the left and an optional filter (funnel) button. */
export default function SearchBar({
  value,
  onChange,
  label,
  placeholder = 'Search',
  onFilterClick,
  activeFilters = 0,
  filtersOpen,
}: SearchBarProps) {
  const id = useId()
  return (
    <div className="flex items-center gap-2 rounded-full border border-gray-300 py-1 pr-2 pl-4 transition focus-within:border-gray-500 focus-within:ring-2 focus-within:ring-gray-900/10">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <SearchIcon className="shrink-0 text-charcoal" size={22} />
      <input
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent py-1.5 text-lg text-gray-900 outline-none placeholder:text-gray-400"
      />
      {onFilterClick && (
        <button
          type="button"
          onClick={onFilterClick}
          aria-expanded={filtersOpen}
          aria-label={activeFilters ? `Filters (${activeFilters} on)` : 'Filters'}
          className="relative grid size-10 shrink-0 place-items-center rounded-full text-charcoal hover:bg-gray-100"
        >
          <FilterIcon size={24} />
          {activeFilters > 0 && (
            <span className="bg-brand-strong absolute top-0.5 right-0.5 grid size-4 place-items-center rounded-full text-[10px] font-bold">
              {activeFilters}
            </span>
          )}
        </button>
      )}
    </div>
  )
}
