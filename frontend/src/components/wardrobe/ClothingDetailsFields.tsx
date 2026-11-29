import { useId } from 'react'
import { CATEGORIES, categoryLabel } from '../../lib/categories'
import { tagsError, type DetailsFormValues } from '../../lib/clothingForm'
import TextField from '../ui/TextField'

interface ClothingDetailsFieldsProps {
  values: DetailsFormValues
  onChange: (values: DetailsFormValues) => void
  /** Field errors from the backend (name, category, color, tags...). */
  errors: Record<string, string>
  disabled?: boolean
}

/**
 * Name, category, colour and tags. Shared by the Add Item popup and the edit form on the item
 * page, so both always look and validate the same way.
 *
 * It's a "controlled" component: it doesn't keep its own state. The parent passes the current
 * values in and gets every change back through onChange.
 *
 * Category (Phase 9): a row of chips instead of a dropdown. Underneath they are real radio
 * buttons, so arrow keys, Tab and screen readers work as for any "pick one" choice.
 */
export default function ClothingDetailsFields({ values, onChange, errors, disabled }: ClothingDetailsFieldsProps) {
  const categoryId = useId()
  const set = (patch: Partial<DetailsFormValues>) => onChange({ ...values, ...patch })

  return (
    <div className="flex flex-col gap-5">
      <TextField
        large
        label="Name"
        value={values.name}
        onChange={(e) => set({ name: e.target.value })}
        error={errors.name}
        placeholder="e.g. Mid wash jeans"
        maxLength={120}
        disabled={disabled}
      />

      <fieldset className="flex flex-col gap-2" aria-describedby={errors.category ? `${categoryId}-error` : undefined}>
        <legend className="mb-1 text-lg text-gray-900 sm:text-xl">Category</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <label key={c.value} className="cursor-pointer">
              <input
                type="radio"
                name={categoryId}
                value={c.value}
                checked={values.category === c.value}
                onChange={() => set({ category: c.value })}
                disabled={disabled}
                className="peer sr-only"
              />
              <span className="block rounded-full border border-gray-300 px-4 py-1.5 transition peer-checked:border-transparent peer-checked:bg-brand-strong peer-checked:font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-gray-900/40 hover:border-gray-400">
                {categoryLabel(c.value)}
              </span>
            </label>
          ))}
        </div>
        {errors.category && (
          <p id={`${categoryId}-error`} className="text-sm text-red-600">
            {errors.category}
          </p>
        )}
      </fieldset>

      <TextField
        large
        label="Colour (optional)"
        value={values.color}
        onChange={(e) => set({ color: e.target.value })}
        error={errors.color}
        placeholder="e.g. navy"
        maxLength={40}
        disabled={disabled}
      />

      <TextField
        large
        label="Tags (optional)"
        value={values.tags}
        onChange={(e) => set({ tags: e.target.value })}
        error={tagsError(errors)}
        hint="Separate tags with commas."
        placeholder="casual, summer, work"
        disabled={disabled}
      />
    </div>
  )
}
