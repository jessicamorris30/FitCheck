import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { parseApiError } from '../api/errors'
import { listOutfits } from '../api/outfits'
import ManageCategoriesDialog from '../components/outfits/ManageCategoriesDialog'
import NewCategoryChip from '../components/outfits/NewCategoryChip'
import OutfitCollage from '../components/outfits/OutfitCollage'
import Chip, { ChipRow } from '../components/ui/Chip'
import ItemCard from '../components/ui/ItemCard'
import SearchBar from '../components/ui/SearchBar'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useOutfitCategories } from '../hooks/useOutfitCategories'
import { useSearchText } from '../hooks/useSearchText'
import type { Outfit } from '../types'

type Sort = 'recent' | 'newest' | 'name'
const SORTS: { value: Sort; label: string }[] = [
  { value: 'recent', label: 'Recently changed' },
  { value: 'newest', label: 'Newest first' },
  { value: 'name', label: 'A to Z' },
]

/**
 * The Outfits tab (Phase 9.5 look): search, your own category chips (+ New category), and the
 * outfits as collage cards. Search, category and sort live in the address like the wardrobe's.
 * After saving or deleting in Plan / on an outfit's page, a short note says so (passed in the
 * navigation "state", so a reload doesn't repeat it).
 */
export default function OutfitsPage() {
  useDocumentTitle('Outfits')
  const location = useLocation()
  const state = location.state as { justSaved?: string; justDeleted?: string } | null

  const [searchParams, setSearchParams] = useSearchParams()
  const categoryId = searchParams.get('category')
  const sortParam = searchParams.get('sort')
  const sort: Sort = sortParam === 'newest' || sortParam === 'name' ? sortParam : 'recent'
  const [text, setText] = useSearchText()

  const [version, setVersion] = useState(0)
  const [result, setResult] = useState<{ key: number; outfits: Outfit[]; error: string | null } | null>(null)
  useEffect(() => {
    let cancelled = false
    listOutfits()
      .then((outfits) => !cancelled && setResult({ key: version, outfits, error: null }))
      .catch((err) => !cancelled && setResult({ key: version, outfits: [], error: parseApiError(err).message }))
    return () => {
      cancelled = true
    }
  }, [version])
  const loading = result === null // later reloads keep showing the old list meanwhile
  const all = useMemo(() => result?.outfits ?? [], [result])

  const { categories, reload: reloadCategories, create } = useOutfitCategories()
  const [managing, setManaging] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(window.location.search)
      if (value) next.set(key, value)
      else next.delete(key)
      setSearchParams(next)
    },
    [setSearchParams],
  )

  // A category that no longer exists (deleted elsewhere) counts as "All".
  const activeCategory = categories?.find((c) => c.id === categoryId) ?? null

  const shown = useMemo(() => {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean)
    const matches = (o: Outfit) => {
      const haystack = [o.name, o.notes ?? '', ...o.categories.map((c) => c.name), ...o.items.map((i) => i.name)]
        .join(' ')
        .toLowerCase()
      return words.every((w) => haystack.includes(w))
    }
    const list = all.filter((o) => (!activeCategory || o.categories.some((c) => c.id === activeCategory.id)) && matches(o))
    if (sort === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
    if (sort === 'newest') return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return list // the server sends most recently changed first
  }, [all, activeCategory, text, sort])

  return (
    <section className="flex flex-col gap-3">
      <h1 className="sr-only">Your outfits</h1>

      {state?.justSaved && (
        <p role="status" className="rounded-full bg-green-50 px-4 py-2 text-green-800">
          “{state.justSaved}” saved ✓
        </p>
      )}
      {state?.justDeleted && (
        <p role="status" className="rounded-full bg-gray-100 px-4 py-2 text-gray-700">
          “{state.justDeleted}” deleted.
        </p>
      )}

      <SearchBar
        value={text}
        onChange={setText}
        label="Search your outfits"
        onFilterClick={() => setFiltersOpen((o) => !o)}
        filtersOpen={filtersOpen}
        activeFilters={sort !== 'recent' ? 1 : 0}
      />
      {filtersOpen && (
        <div id="outfit-filters" className="flex flex-col gap-4 rounded-[1.75rem] border border-gray-300 p-4 sm:p-5">
          <div role="group" aria-label="Sort" className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-gray-600">Sort</p>
            <div className="flex flex-wrap gap-2">
              {SORTS.map((s) => (
                <Chip key={s.value} selected={sort === s.value} onClick={() => setParam('sort', s.value === 'recent' ? null : s.value)}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </div>
          <button type="button" onClick={() => setManaging(true)} className="self-start font-medium underline underline-offset-4">
            Rename or delete categories
          </button>
        </div>
      )}

      <ChipRow label="Filter by category">
        <Chip selected={!activeCategory} onClick={() => setParam('category', null)}>
          All
        </Chip>
        {categories?.map((c) => (
          <Chip key={c.id} selected={activeCategory?.id === c.id} onClick={() => setParam('category', c.id)}>
            {c.name}
          </Chip>
        ))}
        {categories && <NewCategoryChip onCreate={create} />}
      </ChipRow>

      {!loading && !result?.error && (
        <p className="-mt-1 px-1 text-sm text-gray-500" aria-live="polite">
          {shown.length !== all.length
            ? `${shown.length} of ${all.length} outfits`
            : `${all.length} ${all.length === 1 ? 'outfit' : 'outfits'}`}
        </p>
      )}

      {loading ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" aria-busy="true" aria-label="Loading">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="aspect-[4/5] animate-pulse rounded-[1.75rem] border border-gray-300 bg-photo" />
          ))}
        </ul>
      ) : result?.error ? (
        <p role="alert" className="rounded-[1.75rem] bg-red-50 p-6 text-center text-red-700">
          {result.error}
        </p>
      ) : all.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.75rem] border border-dashed border-gray-300 p-12 text-center">
          <p className="text-lg">You haven't saved any outfits yet.</p>
          <Link to="/plan" className="bg-brand-strong rounded-full px-7 py-2.5 text-lg font-bold">
            Plan your first outfit
          </Link>
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.75rem] border border-dashed border-gray-300 p-12 text-center">
          <p className="text-lg">
            {activeCategory && !text ? `No outfits in “${activeCategory.name}” yet.` : 'Nothing matches.'}
          </p>
          {activeCategory && !text ? (
            <p className="text-gray-600">Open an outfit and tap “{activeCategory.name}” to add it here.</p>
          ) : (
            <button type="button" onClick={() => setSearchParams({})} className="font-medium underline underline-offset-4">
              Show everything
            </button>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {shown.map((outfit) => (
            <li key={outfit.id}>
              <ItemCard title={outfit.name} to={`/outfits/${outfit.id}`}>
                <OutfitCollage items={outfit.items} />
                {outfit.aiPrompt && (
                  <span
                    title={`AI stylist: “${outfit.aiPrompt}”`}
                    className="absolute top-2 left-2 rounded-full bg-violet-600/90 px-2 py-0.5 text-xs font-medium text-snow"
                  >
                    ✨ AI
                  </span>
                )}
              </ItemCard>
            </li>
          ))}
        </ul>
      )}

      {managing && categories && (
        <ManageCategoriesDialog
          categories={categories}
          onCreate={create}
          onChanged={() => {
            reloadCategories()
            setVersion((v) => v + 1) // renamed / deleted categories show on the outfits too
          }}
          onClose={() => setManaging(false)}
        />
      )}
    </section>
  )
}
