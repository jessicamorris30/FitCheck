import { useEffect, useRef, useState } from 'react'
import { parseApiError } from '../../api/errors'
import { deleteOutfitCategory, MAX_CATEGORY_NAME, renameOutfitCategory } from '../../api/outfitCategories'
import type { OutfitCategory } from '../../types'
import Button from '../ui/Button'
import { CloseIcon } from '../ui/icons'
import NewCategoryChip from './NewCategoryChip'

interface ManageCategoriesDialogProps {
  categories: OutfitCategory[]
  onCreate: (name: string) => Promise<unknown>
  /** Something was renamed or deleted: the page reloads its categories (and outfits). */
  onChanged: () => void
  onClose: () => void
}

/**
 * Rename or delete your outfit categories (and make new ones). Deleting asks first and says the
 * outfits in it are kept. A native <dialog>: Esc closes, focus stays inside.
 */
export default function ManageCategoriesDialog({ categories, onCreate, onChanged, onClose }: ManageCategoriesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="manage-categories-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === dialogRef.current && onClose()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-[2rem] border border-gray-300 bg-white p-0 text-gray-900 shadow-xl backdrop:bg-black/40"
    >
      <header className="relative border-b border-gray-300 px-14 py-4 text-center">
        <h2 id="manage-categories-title" className="text-2xl font-bold">
          Your categories
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-1/2 right-4 grid size-10 -translate-y-1/2 place-items-center rounded-full text-charcoal hover:bg-gray-100"
        >
          <CloseIcon size={22} />
        </button>
      </header>
      <div className="flex flex-col gap-4 p-5">
        {categories.length === 0 ? (
          <p className="text-gray-600">No categories yet. Make one below, then put outfits in it from their pages.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-200">
            {categories.map((c) => (
              <CategoryRow key={c.id} category={c} onChanged={onChanged} />
            ))}
          </ul>
        )}
        <div>
          <NewCategoryChip onCreate={onCreate} />
        </div>
        <Button variant="outline" onClick={onClose} className="self-end">
          Done
        </Button>
      </div>
    </dialog>
  )
}

function CategoryRow({ category, onChanged }: { category: OutfitCategory; onChanged: () => void }) {
  const [mode, setMode] = useState<'view' | 'rename' | 'delete'>('view')
  const [name, setName] = useState(category.name)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setMode('view')
      onChanged()
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed.fieldErrors.name ?? parsed.message)
    } finally {
      setBusy(false)
    }
  }

  const count = `${category.outfitCount} ${category.outfitCount === 1 ? 'outfit' : 'outfits'}`

  return (
    <li className="flex flex-col gap-2 py-3">
      {mode === 'rename' ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && name.trim()) run(() => renameOutfitCategory(category.id, name.trim()))
              if (e.key === 'Escape') {
                e.stopPropagation()
                setMode('view')
              }
            }}
            maxLength={MAX_CATEGORY_NAME}
            aria-label={`New name for ${category.name}`}
            className="min-w-0 flex-1 rounded-xl border border-gray-300 px-3 py-1.5 outline-none focus:border-gray-900"
          />
          <Button
            variant="brand"
            className="!px-4 !py-1.5 !text-base"
            loading={busy}
            disabled={!name.trim()}
            onClick={() => run(() => renameOutfitCategory(category.id, name.trim()))}
          >
            Save
          </Button>
          <button type="button" onClick={() => setMode('view')} className="rounded-full px-3 py-1.5 hover:bg-gray-100">
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-medium">{category.name}</span>
          <span className="text-sm text-gray-500">{count}</span>
          <button
            type="button"
            onClick={() => {
              setName(category.name)
              setMode('rename')
            }}
            className="rounded-full px-3 py-1 text-sm hover:bg-gray-100"
          >
            Rename
          </button>
          <button type="button" onClick={() => setMode('delete')} className="rounded-full px-3 py-1 text-sm text-red-700 hover:bg-red-50">
            Delete
          </button>
        </div>
      )}
      {mode === 'delete' && (
        <div role="alertdialog" aria-label={`Delete ${category.name}`} className="rounded-2xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm text-red-800">
            Delete “{category.name}”? {category.outfitCount > 0 ? `Its ${count} stay; they just won't be in this category.` : ''}
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => deleteOutfitCategory(category.id))}
              className="rounded-full bg-red-600 px-4 py-1.5 text-sm font-semibold text-snow hover:bg-red-700 disabled:opacity-60"
            >
              {busy ? 'Deleting…' : 'Delete'}
            </button>
            <button type="button" onClick={() => setMode('view')} className="rounded-full px-4 py-1.5 text-sm hover:bg-white">
              Keep it
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  )
}
