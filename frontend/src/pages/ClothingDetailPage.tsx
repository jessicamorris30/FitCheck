import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { deleteClothingItem, getClothingItem, updateClothingItem } from '../api/clothing'
import { parseApiError } from '../api/errors'
import Button from '../components/ui/Button'
import { ChevronLeftIcon } from '../components/ui/icons'
import ClothingDetailsFields from '../components/wardrobe/ClothingDetailsFields'
import { categoryLabel } from '../lib/categories'
import { formValuesFromItem, toClothingDetails, type DetailsFormValues } from '../lib/clothingForm'
import type { ClothingItem } from '../types'

type Mode = 'view' | 'edit' | 'confirm-delete'

/**
 * /wardrobe/:id: one item with a large photo, its details, and Edit / Delete (Phase 9.4 look).
 *
 * The page switches between three modes instead of opening pop-ups:
 * view → edit (inline form) and view → confirm-delete (inline "are you sure?").
 */
export default function ClothingDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const backTo = (location.state as { from?: string } | null)?.from ?? '/wardrobe'

  // Same pattern as WardrobePage: each result remembers which item id it was for, and
  // "loading" is derived from that instead of being stored separately.
  const [result, setResult] = useState<{ id: string; item: ClothingItem | null; status: number; error: string | null } | null>(null)
  const loading = result?.id !== id

  useEffect(() => {
    let cancelled = false
    getClothingItem(id)
      .then((item) => {
        if (!cancelled) setResult({ id, item, status: 200, error: null })
      })
      .catch((err) => {
        const { status, message } = parseApiError(err)
        if (!cancelled) setResult({ id, item: null, status, error: message })
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const [mode, setMode] = useState<Mode>('view')
  const [form, setForm] = useState<DetailsFormValues | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const backLink = (
    <Link to={backTo} className="flex items-center gap-1 self-start text-gray-600 hover:text-gray-900">
      <ChevronLeftIcon size={18} /> Back to wardrobe
    </Link>
  )

  if (loading) {
    return (
      <section className="flex flex-col gap-6" aria-busy="true">
        {backLink}
        <div className="grid animate-pulse gap-8 md:grid-cols-2">
          <div className="aspect-square rounded-[1.75rem] bg-photo" />
          <div className="space-y-3">
            <div className="h-8 w-2/3 rounded bg-gray-100" />
            <div className="h-4 w-1/3 rounded bg-gray-100" />
          </div>
        </div>
      </section>
    )
  }

  const item = result?.item
  if (!item) {
    // 404 covers both "doesn't exist" and "isn't yours": the backend deliberately doesn't say which.
    return (
      <section className="flex flex-col gap-6">
        {backLink}
        <div className="rounded-[1.75rem] border border-dashed border-gray-300 p-12 text-center">
          <p className="font-medium">{result?.status === 404 ? 'This item could not be found.' : result?.error}</p>
          <p className="mt-1 text-sm text-gray-500">It may have been deleted.</p>
        </div>
      </section>
    )
  }

  function startEdit() {
    setForm(formValuesFromItem(item!))
    setFieldErrors({})
    setActionError(null)
    setMode('edit')
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!form) return
    setBusy(true)
    setActionError(null)
    setFieldErrors({})
    try {
      const updated = await updateClothingItem(item!.id, toClothingDetails(form))
      setResult({ id, item: updated, status: 200, error: null })
      setMode('view')
    } catch (err) {
      const parsed = parseApiError(err)
      setActionError(parsed.message)
      setFieldErrors(parsed.fieldErrors)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    setActionError(null)
    try {
      await deleteClothingItem(item!.id)
      // replace: the deleted item's page shouldn't be reachable with the Back button.
      navigate(backTo, { replace: true })
    } catch (err) {
      setActionError(parseApiError(err).message)
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-6">
      {backLink}

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        {/* Like a big wardrobe card: the whole item on light grey, never cropped. */}
        <div className="overflow-hidden rounded-[1.75rem] border border-gray-300 bg-photo">
          <img src={item.imageUrl} alt={item.name} className="aspect-square w-full object-contain p-4 md:aspect-[4/5]" />
        </div>

        <div className="flex flex-col gap-6">
          {actionError && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {actionError}
            </p>
          )}

          {mode === 'edit' && form ? (
            <form onSubmit={handleSave} noValidate className="flex flex-col gap-6">
              <h1 className="text-3xl font-bold">Edit item</h1>
              <ClothingDetailsFields values={form} onChange={setForm} errors={fieldErrors} disabled={busy} />
              <div className="flex gap-3">
                <Button type="submit" variant="brand" loading={busy}>
                  Save changes
                </Button>
                <Button type="button" variant="outline" onClick={() => setMode('view')} disabled={busy}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-col gap-3">
                <h1 className="text-3xl font-bold sm:text-4xl">{item.name}</h1>
                <dl className="flex flex-wrap gap-2">
                  <dt className="sr-only">Category</dt>
                  <dd className="rounded-full border border-gray-300 px-4 py-1.5">{categoryLabel(item.category)}</dd>
                  {item.color && (
                    <>
                      <dt className="sr-only">Colour</dt>
                      <dd className="rounded-full border border-gray-300 px-4 py-1.5">{item.color}</dd>
                    </>
                  )}
                </dl>
              </div>

              {item.tags.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-semibold text-gray-600">Tags</p>
                  {/* Each tag opens the wardrobe filtered to it. */}
                  <ul className="flex flex-wrap gap-2" aria-label="Tags">
                    {item.tags.map((tag) => (
                      <li key={tag}>
                        <Link
                          to={`/wardrobe?tag=${encodeURIComponent(tag.toLowerCase())}`}
                          title={`Show everything tagged "${tag}"`}
                          className="block rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
                        >
                          #{tag}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-sm text-gray-500">
                Added {new Date(item.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
              </p>

              {mode === 'confirm-delete' ? (
                <div role="alertdialog" aria-label="Confirm delete" className="rounded-[1.5rem] border border-red-200 bg-red-50 p-5">
                  <p className="font-medium text-red-800">Delete “{item.name}”?</p>
                  <p className="mt-1 text-sm text-red-700">The photo will be removed too. This can't be undone.</p>
                  <div className="mt-4 flex gap-3">
                    <button
                      onClick={handleDelete}
                      disabled={busy}
                      className="rounded-full bg-red-600 px-5 py-2 font-semibold text-snow hover:bg-red-700 dark:hover:bg-red-400 disabled:opacity-60"
                    >
                      {busy ? 'Deleting…' : 'Delete'}
                    </button>
                    <button
                      onClick={() => setMode('view')}
                      disabled={busy}
                      className="rounded-full px-5 py-2 font-medium text-gray-700 hover:bg-white disabled:opacity-40"
                    >
                      Keep it
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-3">
                  <Button variant="brand" onClick={startEdit}>
                    Edit
                  </Button>
                  <button
                    onClick={() => setMode('confirm-delete')}
                    className="rounded-full border border-red-300 px-6 py-2.5 text-lg font-medium text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}
