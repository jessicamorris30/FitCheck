import type { ClothingItem } from '../../types'
import ClothingCard from './ClothingCard'

const GRID = 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4'

/** Responsive grid: 2 columns on phones, 4 on wide screens (as in the mockups). */
export default function ClothingGrid({ items }: { items: ClothingItem[] }) {
  return (
    <ul className={GRID}>
      {items.map((item) => (
        // key: React uses it to track which card is which between renders. Must be unique and stable.
        <li key={item.id}>
          <ClothingCard item={item} />
        </li>
      ))}
    </ul>
  )
}

/** Placeholder cards (same shape as the real ones) shown while the wardrobe is loading. */
export function ClothingGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul className={GRID} aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className="animate-pulse rounded-[1.75rem] border border-gray-300">
          <div className="flex h-11 items-center justify-center border-b border-gray-300">
            <div className="h-4 w-1/2 rounded bg-gray-100" />
          </div>
          <div className="m-1 mt-1.5 aspect-square rounded-b-[1.25rem] bg-photo" />
        </li>
      ))}
    </ul>
  )
}
