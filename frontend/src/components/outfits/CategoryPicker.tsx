import type { OutfitCategory } from '../../types'
import Chip from '../ui/Chip'
import NewCategoryChip from './NewCategoryChip'

interface CategoryPickerProps {
  /** Your categories (null while loading). */
  categories: OutfitCategory[] | null
  selectedIds: string[]
  onChange: (ids: string[]) => void
  /** Makes a new category; the picker then ticks it. */
  onCreate: (name: string) => Promise<OutfitCategory>
  disabled?: boolean
}

/**
 * Pick which of your categories an outfit is in: tap a chip to put it in or take it out, or make
 * a new one with "+ New category" (it's ticked straight away). Used when saving an outfit and on
 * the outfit's page.
 */
export default function CategoryPicker({ categories, selectedIds, onChange, onCreate, disabled }: CategoryPickerProps) {
  const toggle = (id: string) =>
    onChange(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id])

  return (
    <div role="group" aria-label="Categories" className="flex flex-col gap-2">
      <p className="text-lg text-gray-900">Categories</p>
      {categories === null ? (
        <div className="h-9 w-48 animate-pulse rounded-full bg-gray-100" />
      ) : (
        <div className="flex flex-wrap items-start gap-2">
          {categories.map((c) => (
            <Chip key={c.id} selected={selectedIds.includes(c.id)} onClick={() => toggle(c.id)} disabled={disabled}>
              {c.name}
            </Chip>
          ))}
          <NewCategoryChip
            onCreate={async (name) => {
              const made = await onCreate(name)
              onChange([...selectedIds, made.id])
            }}
          />
        </div>
      )}
      {categories?.length === 0 && (
        <p className="text-sm text-gray-500">Make your own categories, like "Work", "Gym" or "Date night".</p>
      )}
    </div>
  )
}
