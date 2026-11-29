import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { parseApiError } from '../api/errors'
import { deleteOutfit, outfitInput, updateOutfit } from '../api/outfits'
import OutfitCalendarPanel from '../components/calendar/OutfitCalendarPanel'
import CategoryPicker from '../components/outfits/CategoryPicker'
import Button from '../components/ui/Button'
import { ChevronLeftIcon } from '../components/ui/icons'
import ClothingGrid, { ClothingGridSkeleton } from '../components/wardrobe/ClothingGrid'
import { useOutfit } from '../hooks/useOutfit'
import { useOutfitCategories } from '../hooks/useOutfitCategories'
import type { Outfit } from '../types'

/**
 * /outfits/:id (Phase 9.5 look): one saved outfit with its items in order, its categories (tap to
 * put it in or take it out, saved at once), when it's on the calendar, plus Edit and Delete.
 * Delete asks for confirmation inside the page (same pattern as the item page).
 */
export default function OutfitDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const justSaved = (location.state as { justSaved?: string } | null)?.justSaved

  const { loading, outfit: loaded, status, error } = useOutfit(id)
  // After a category change, the saved outfit as the server returned it.
  const [updated, setUpdated] = useState<Outfit | null>(null)
  const outfit = updated?.id === id ? updated : loaded

  const { categories, create } = useOutfitCategories()
  const [pendingIds, setPendingIds] = useState<string[] | null>(null)
  const [categoryError, setCategoryError] = useState<string | null>(null)

  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const backLink = (
    <Link to="/outfits" className="flex items-center gap-1 self-start text-gray-600 hover:text-gray-900">
      <ChevronLeftIcon size={18} /> Back to outfits
    </Link>
  )

  if (loading) {
    return (
      <section className="flex flex-col gap-6" aria-busy="true">
        {backLink}
        <div className="h-10 w-1/3 animate-pulse rounded-full bg-gray-100" />
        <ClothingGridSkeleton count={4} />
      </section>
    )
  }

  if (!outfit) {
    // 404 covers "doesn't exist" and "isn't yours": the backend deliberately doesn't say which.
    return (
      <section className="flex flex-col gap-6">
        {backLink}
        <div className="rounded-[1.75rem] border border-dashed border-gray-300 p-12 text-center">
          <p className="font-medium">{status === 404 ? 'This outfit could not be found.' : error}</p>
          <p className="mt-1 text-sm text-gray-500">It may have been deleted.</p>
        </div>
      </section>
    )
  }

  // Tapping a category saves straight away (the chip changes at once; it flips back on an error).
  async function changeCategories(ids: string[]) {
    const current = outfit!
    setPendingIds(ids)
    setCategoryError(null)
    try {
      setUpdated(await updateOutfit(current.id, outfitInput(current, { categoryIds: ids })))
    } catch (err) {
      setCategoryError(parseApiError(err).message)
    } finally {
      setPendingIds(null)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteOutfit(outfit!.id)
      // replace: the deleted outfit's page shouldn't be reachable with the Back button.
      navigate('/outfits', { replace: true, state: { justDeleted: outfit!.name } })
    } catch (err) {
      setDeleteError(parseApiError(err).message)
      setDeleting(false)
    }
  }

  return (
    <section className="flex flex-col gap-6">
      {backLink}

      {justSaved && (
        <p role="status" className="rounded-full bg-green-50 px-4 py-2 text-green-800">
          Changes to “{justSaved}” saved ✓
        </p>
      )}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-3xl font-bold sm:text-4xl">{outfit.name}</h1>
          <p className="text-gray-500">
            {outfit.items.length} {outfit.items.length === 1 ? 'item' : 'items'} · Updated{' '}
            {new Date(outfit.updatedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
          </p>
          {outfit.aiPrompt && (
            <p className="self-start rounded-full bg-violet-50 px-4 py-1.5 text-sm text-violet-900">
              ✨ Suggested by the AI stylist for “{outfit.aiPrompt}”
            </p>
          )}
          {outfit.notes && <p className="max-w-prose whitespace-pre-line text-gray-700">{outfit.notes}</p>}
        </div>

        {!confirming && (
          <div className="flex gap-3">
            <Button variant="brand" onClick={() => navigate(`/outfits/${outfit.id}/edit`)}>
              Edit
            </Button>
            <button
              onClick={() => setConfirming(true)}
              className="rounded-full border border-red-300 px-6 py-2.5 text-lg font-medium text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        )}
      </header>

      {confirming && (
        <div role="alertdialog" aria-label="Confirm delete" className="rounded-[1.5rem] border border-red-200 bg-red-50 p-5">
          <p className="font-medium text-red-800">Delete the outfit “{outfit.name}”?</p>
          <p className="mt-1 text-sm text-red-700">Your clothes stay in your wardrobe. Only this outfit is removed.</p>
          {deleteError && <p className="mt-2 text-sm text-red-800">{deleteError}</p>}
          <div className="mt-4 flex gap-3">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-full bg-red-600 px-5 py-2 font-semibold text-snow hover:bg-red-700 dark:hover:bg-red-400 disabled:opacity-60"
            >
              {deleting ? 'Deleting…' : 'Delete outfit'}
            </button>
            <button
              onClick={() => setConfirming(false)}
              disabled={deleting}
              className="rounded-full px-5 py-2 font-medium text-gray-700 hover:bg-white disabled:opacity-40"
            >
              Keep it
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1">
        <CategoryPicker
          categories={categories}
          selectedIds={pendingIds ?? outfit.categories.map((c) => c.id)}
          onChange={changeCategories}
          onCreate={create}
          disabled={pendingIds !== null}
        />
        {categoryError && (
          <p role="alert" className="text-sm text-red-600">
            {categoryError}
          </p>
        )}
      </div>

      <OutfitCalendarPanel outfitId={outfit.id} />

      {/* The items in the outfit's order. Each card opens that piece of clothing. */}
      <ClothingGrid items={outfit.items} />
    </section>
  )
}
