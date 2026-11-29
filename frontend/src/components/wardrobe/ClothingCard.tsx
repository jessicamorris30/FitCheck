import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { ClothingItem } from '../../types'
import ItemCard, { CardPhoto } from '../ui/ItemCard'

/** One item in the wardrobe grid (the mockups' card: name on top, photo below). Opens its page. */
export default function ClothingCard({ item }: { item: ClothingItem }) {
  // If the image fails (e.g. its signed link expired after the page sat open for a long time),
  // show a neutral placeholder instead of the browser's broken-image icon.
  const [broken, setBroken] = useState(false)
  // Remember where we came from (e.g. /wardrobe?category=SHOES&q=black) so "Back" on the item's
  // page returns to the same filtered view.
  const location = useLocation()

  return (
    <ItemCard title={item.name} to={`/wardrobe/${item.id}`} state={{ from: location.pathname + location.search }}>
      {broken ? (
        <span className="text-sm text-gray-500">Image unavailable</span>
      ) : (
        <CardPhoto src={item.thumbnailUrl} alt="" onError={() => setBroken(true)} />
      )}
    </ItemCard>
  )
}
