import { CATEGORIES } from '../../lib/categories'
import type { ClothingCategory } from '../../types'
import Chip, { ChipRow } from '../ui/Chip'

interface CategoryFilterProps {
  /** The selected category, or null for "All". */
  value: ClothingCategory | null
  onChange: (category: ClothingCategory | null) => void
}

/** The chips from the mockups: All, Tops, Bottoms, ... (scrolls sideways when they don't fit). */
export default function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const options: { value: ClothingCategory | null; label: string }[] = [{ value: null, label: 'All' }, ...CATEGORIES]

  return (
    <ChipRow label="Filter by category">
      {options.map((option) => (
        <Chip key={option.label} selected={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </Chip>
      ))}
    </ChipRow>
  )
}
