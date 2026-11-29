import type { ClothingItem } from '../../types'

/**
 * An outfit laid out like the mockups' Outfits cards: outerwear on the left; top (or dress),
 * bottom and shoes down the middle; accessories (and anything else) on the right. Every photo is
 * shown whole (never cropped), on the card's light-grey background. Up to 3 per side column.
 */
export default function OutfitCollage({ items }: { items: ClothingItem[] }) {
  const left = items.filter((i) => i.category === 'OUTERWEAR').slice(0, 2)
  const order = ['TOP', 'DRESS', 'BOTTOM', 'SHOES'] as const
  const middle = items
    .filter((i) => (order as readonly string[]).includes(i.category))
    .sort((a, b) => order.indexOf(a.category as (typeof order)[number]) - order.indexOf(b.category as (typeof order)[number]))
    .slice(0, 4)
  const right = items.filter((i) => i.category === 'ACCESSORY' || i.category === 'OTHER').slice(0, 3)

  if (items.length === 0) return null

  const column = (list: ClothingItem[], className: string) =>
    list.length > 0 && (
      <div className={`flex min-h-0 min-w-0 flex-col items-center justify-center gap-1 ${className}`}>
        {list.map((item) => (
          <img
            key={item.id}
            src={item.thumbnailUrl}
            alt=""
            loading="lazy"
            className="min-h-0 w-full flex-1 object-contain"
          />
        ))}
      </div>
    )

  // Nothing for the middle (e.g. just a coat and a bag): show what there is, centred.
  if (middle.length === 0) {
    return <div className="flex h-full w-full p-2 sm:p-3">{column([...left, ...right].slice(0, 4), 'flex-1')}</div>
  }
  return (
    <div className="flex h-full w-full gap-1 p-2 sm:p-3">
      {column(left, 'basis-1/4')}
      {column(middle, 'basis-1/2 flex-1')}
      {column(right, 'basis-1/4')}
    </div>
  )
}
