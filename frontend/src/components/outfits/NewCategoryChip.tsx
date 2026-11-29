import { useState } from 'react'
import { parseApiError } from '../../api/errors'
import { MAX_CATEGORY_NAME } from '../../api/outfitCategories'
import { PlusIcon } from '../ui/icons'

/**
 * The "+ New category" chip. Tapping it turns it into a small name box (Enter or Add saves,
 * Escape or Cancel goes back). `onCreate` does the saving and may reject with the API's error,
 * e.g. "You already have a category called ...", which is shown under the box.
 */
export default function NewCategoryChip({ onCreate }: { onCreate: (name: string) => Promise<unknown> }) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function close() {
    setEditing(false)
    setName('')
    setError(null)
  }

  async function save() {
    if (!name.trim()) return
    setSaving(true)
    setError(null)
    try {
      await onCreate(name.trim())
      close()
    } catch (err) {
      const parsed = parseApiError(err)
      setError(parsed.fieldErrors.name ?? parsed.message)
    } finally {
      setSaving(false)
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex shrink-0 items-center gap-1 rounded-full border border-dashed border-gray-400 px-4 py-1.5 whitespace-nowrap text-gray-700 hover:border-gray-600 hover:text-gray-900"
      >
        <PlusIcon size={14} /> New category
      </button>
    )
  }

  // A <form> can't sit inside another <form>, so this is a group that submits on Enter itself.
  return (
    <div className="flex shrink-0 flex-col gap-1">
      <div
        role="group"
        aria-label="New category"
        className="flex items-center gap-1 rounded-full border border-gray-400 py-0.5 pr-1 pl-3"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation()
            close()
          }
        }}
      >
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault() // inside the outfit's save form: Enter must not save the outfit
              save()
            }
          }}
          maxLength={MAX_CATEGORY_NAME}
          placeholder="e.g. Date night"
          aria-label="Category name"
          aria-invalid={error ? true : undefined}
          disabled={saving}
          className="w-32 bg-transparent py-1 outline-none sm:w-40"
        />
        <button
          type="button"
          onClick={save}
          disabled={saving || !name.trim()}
          className="bg-brand-strong rounded-full px-3 py-1 text-sm font-semibold disabled:opacity-50"
        >
          Add
        </button>
        <button type="button" onClick={close} className="rounded-full px-2 py-1 text-sm text-gray-600 hover:bg-gray-100">
          Cancel
        </button>
      </div>
      {error && (
        <p role="alert" className="px-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
