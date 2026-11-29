import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckIcon } from './icons'

interface ItemCardProps {
  /** Shown in the card's header, above the photo. */
  title: string
  /** The picture area: a photo, or several (an outfit collage). Sits on the light-grey photo background. */
  children: ReactNode
  /** Makes the whole card a link. */
  to?: string
  /** Router state passed with the link (e.g. where to go "Back" to). */
  state?: unknown
  /** Makes the whole card a button (e.g. pick an item on the Plan page). */
  onClick?: () => void
  /**
   * Plan page: shows the round check in the corner. true = ticked (gradient), false = empty circle,
   * undefined = no check at all.
   */
  selected?: boolean
  /** Extra label for screen readers, e.g. "Select" / "Selected". */
  ariaLabel?: string
}

/**
 * The card from the mockups: name on top, a thin line, then the photo on light grey, all in a
 * rounded outline. Used for clothes, outfits and (later) anything shown as a grid.
 */
export default function ItemCard({ title, children, to, state, onClick, selected, ariaLabel }: ItemCardProps) {
  const body = (
    <>
      <div className="truncate border-b border-gray-300 px-3 py-2 text-center text-base sm:text-lg">{title}</div>
      <div className="relative m-1 mt-1.5 flex aspect-square items-center justify-center overflow-hidden rounded-b-[1.25rem] bg-photo">
        {children}
      </div>
      {selected !== undefined && (
        <span
          aria-hidden="true"
          className={`absolute -top-2 -right-2 grid size-9 place-items-center rounded-full border-2 border-white shadow-sm ${
            selected ? 'bg-brand-strong' : 'bg-gray-200'
          }`}
        >
          {selected && <CheckIcon size={20} />}
        </span>
      )}
    </>
  )
  const shell =
    'relative block rounded-[1.75rem] border border-gray-300 bg-white text-left transition hover:border-gray-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral'

  if (to) {
    return (
      <Link to={to} state={state} className={shell} aria-label={ariaLabel}>
        {body}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${shell} w-full`} aria-label={ariaLabel} aria-pressed={selected}>
        {body}
      </button>
    )
  }
  return <div className={shell}>{body}</div>
}

/** A clothing photo inside an ItemCard: the whole item visible, never cropped. */
export function CardPhoto({ src, alt, onError }: { src: string; alt: string; onError?: () => void }) {
  // loading="lazy": only downloaded as it scrolls into view.
  return <img src={src} alt={alt} loading="lazy" onError={onError} className="h-full w-full object-contain" />
}
