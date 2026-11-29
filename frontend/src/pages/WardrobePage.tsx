import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { listClothing } from '../api/clothing'
import { parseApiError } from '../api/errors'
import Button from '../components/ui/Button'
import SearchBar from '../components/ui/SearchBar'
import CategoryFilter from '../components/wardrobe/CategoryFilter'
import ClothingGrid, { ClothingGridSkeleton } from '../components/wardrobe/ClothingGrid'
import WardrobeFilters from '../components/wardrobe/WardrobeFilters'
import { useAddItem, useOnItemAdded } from '../hooks/useAddItem'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { activeFilterCount, applyQuery, filterOptions, readQuery, writeQuery, type WardrobeQuery } from '../lib/wardrobeFilters'
import type { ClothingItem } from '../types'

/**
 * Your wardrobe (Phase 9.4 look): search, filters, category chips and the grid of clothes.
 *
 * The whole wardrobe is loaded once; search, chips and filters then work instantly in the browser
 * (lib/wardrobeFilters). They live in the page address, so Back, refresh and links keep them.
 */
export default function WardrobePage() {
  useDocumentTitle('Wardrobe')
  const [searchParams, setSearchParams] = useSearchParams()
  const query = useMemo(() => readQuery(searchParams), [searchParams])

  const [reloadKey, setReloadKey] = useState(0) // bump to re-fetch (the "Try again" button)
  // Each result remembers which load it was for; "loading" = the newest result is for an older one.
  const [result, setResult] = useState<{ key: number; items: ClothingItem[]; error: string | null } | null>(null)
  const loading = result?.key !== reloadKey
  const all = useMemo(() => result?.items ?? [], [result])
  const error = loading ? null : (result?.error ?? null)

  useEffect(() => {
    let cancelled = false // ignore a slow response if the page was left
    listClothing()
      .then((data) => {
        if (!cancelled) setResult({ key: reloadKey, items: data, error: null })
      })
      .catch((err) => {
        if (!cancelled) setResult({ key: reloadKey, items: [], error: parseApiError(err).message })
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  // The Add Item popup lives in the layout (the bottom bar's + opens it from any page).
  const openAddItem = useAddItem()
  // Show a freshly added item immediately, without re-fetching.
  useOnItemAdded((item) => setResult((prev) => (prev ? { ...prev, items: [item, ...prev.items] } : prev)))

  // Typing replaces the history entry (no Back step per letter); chips and filters add one.
  const update = useCallback(
    (next: WardrobeQuery, replace = false) => setSearchParams(writeQuery(next), { replace }),
    [setSearchParams],
  )

  // The search box keeps its own text and filters as you type; the address is updated once typing
  // pauses. (Updating it on every letter lets a late, older address overwrite newer typing.)
  // If the address changes some other way (Back, "Show everything"), the box follows it.
  const [text, setText] = useState(query.q)
  const [seenQ, setSeenQ] = useState(query.q)
  if (query.q !== seenQ) {
    setSeenQ(query.q)
    setText(query.q)
  }
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(typing.current), [])
  const search = (q: string) => {
    setText(q)
    clearTimeout(typing.current)
    typing.current = setTimeout(() => {
      setSeenQ(q)
      // Only touch ?q= on the address as it is NOW (read from the browser: React Router's own copy
      // in this callback is from when the timer started), so a chip tapped meanwhile is kept.
      const next = new URLSearchParams(window.location.search)
      if (q) next.set('q', q)
      else next.delete('q')
      setSearchParams(next, { replace: true })
    }, 250)
  }

  const [filtersOpen, setFiltersOpen] = useState(false)
  const shown = useMemo(() => applyQuery(all, { ...query, q: text }), [all, query, text])
  const options = useMemo(() => filterOptions(all), [all])
  const narrowed = shown.length !== all.length
  const filterCount = activeFilterCount(query)

  return (
    <section className="flex flex-col gap-3">
      <h1 className="sr-only">Your wardrobe</h1>

      <SearchBar
        value={text}
        onChange={search}
        label="Search your wardrobe"
        onFilterClick={() => setFiltersOpen((o) => !o)}
        filtersOpen={filtersOpen}
        activeFilters={filterCount}
      />
      {filtersOpen && (
        <WardrobeFilters id="wardrobe-filters" query={query} options={options} onChange={(next) => update(next)} />
      )}
      <CategoryFilter value={query.category} onChange={(category) => update({ ...query, category })} />

      {!loading && !error && (
        <p className="-mt-1 px-1 text-sm text-gray-500" aria-live="polite">
          {narrowed ? `${shown.length} of ${all.length} items` : `${all.length} ${all.length === 1 ? 'item' : 'items'}`}
        </p>
      )}

      {loading ? (
        <ClothingGridSkeleton />
      ) : error ? (
        <div role="alert" className="rounded-[1.75rem] border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-700">{error}</p>
          <button onClick={() => setReloadKey((k) => k + 1)} className="mt-3 font-medium text-red-800 underline">
            Try again
          </button>
        </div>
      ) : all.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-[1.75rem] border border-dashed border-gray-300 p-12 text-center">
          <p className="text-lg">Your wardrobe is empty. Add your first piece of clothing to get started.</p>
          <Button variant="brand" onClick={openAddItem}>
            Add an item
          </Button>
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.75rem] border border-dashed border-gray-300 p-12 text-center">
          <p className="text-lg">Nothing matches.</p>
          <button
            type="button"
            onClick={() => update({ category: null, q: '', colors: [], tags: [], sort: query.sort })}
            className="font-medium underline underline-offset-4"
          >
            Show everything
          </button>
        </div>
      ) : (
        <ClothingGrid items={shown} />
      )}
    </section>
  )
}
