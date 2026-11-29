import { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronUpIcon, PlusIcon } from '../ui/icons'

const LINKS: [to: string, label: string][] = [
  ['/wardrobe', 'Wardrobe'],
  ['/outfits', 'Outfits'],
  ['/plan', 'Plan'],
  ['/calendar', 'Calendar'],
]

/**
 * The bottom bar from the mockups: Wardrobe · Outfits · + · Plan · Calendar.
 *
 * On Home it's always there. On every other page it's folded away behind a small ^ tab in the +
 * button's spot (more room for clothes). The tab slides the bar up (and steps aside); it folds again
 * after picking a page, on a tap anywhere else, or on Escape (focus goes back to the tab).
 * While folded its links are `inert`: not clickable and skipped by Tab and screen readers.
 */
export default function BottomNav({ folded }: { folded: boolean }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)
  const tab = useRef<HTMLButtonElement>(null)

  // Fold again on another page.
  const [path, setPath] = useState(location.pathname)
  if (path !== location.pathname) {
    setPath(location.pathname)
    setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    // Keyboard: move into the bar, so the next Tab reaches its links.
    bar.current?.querySelector('a')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      tab.current?.focus()
    }
    const onPointer = (e: PointerEvent) => {
      if (!bar.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  const hidden = folded && !open
  // Until the Add Item popup (9.3): open the wardrobe's existing form.
  const addItem = () => navigate('/wardrobe?add=1')

  const link = ({ isActive }: { isActive: boolean }) =>
    `flex h-full items-center justify-center px-1 text-[15px] font-bold whitespace-nowrap sm:text-xl lg:text-2xl ${
      isActive ? 'text-brand' : 'text-gray-900 hover:text-gray-600'
    }`

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
      {folded && (
        <div className={`flex justify-center transition-opacity duration-200 ${open ? 'opacity-0' : 'opacity-100'}`}>
          <button
            ref={tab}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="bottom-nav"
            aria-label="Show the menu"
            inert={open}
            className="pointer-events-auto -mb-px grid h-12 w-28 place-items-center rounded-t-3xl border border-b-0 border-gray-300 bg-white text-charcoal hover:bg-gray-50"
          >
            <ChevronUpIcon size={30} />
          </button>
        </div>
      )}

      <nav
        ref={bar}
        id="bottom-nav"
        aria-label="Main"
        inert={hidden}
        className={`pointer-events-auto absolute inset-x-0 bottom-0 h-[var(--bar-h)] border-t border-gray-300 bg-white pb-[env(safe-area-inset-bottom)] transition-transform duration-300 ${
          hidden ? 'translate-y-[calc(100%+4.5rem)]' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto grid h-full max-w-6xl grid-cols-5 items-center px-1.5 sm:px-4">
          <NavLink to={LINKS[0][0]} className={link}>
            {LINKS[0][1]}
          </NavLink>
          <NavLink to={LINKS[1][0]} className={link}>
            {LINKS[1][1]}
          </NavLink>
          <div className="flex justify-center">
            <button
              type="button"
              onClick={addItem}
              aria-label="Add an item to your wardrobe"
              className="-mt-[calc(var(--bar-h)*0.55)] grid size-16 place-items-center rounded-3xl border border-gray-300 bg-white text-charcoal shadow-sm transition hover:shadow-md sm:size-20 lg:size-24 lg:rounded-[1.75rem]"
            >
              <PlusIcon size={44} className="sm:size-14" />
            </button>
          </div>
          <NavLink to={LINKS[2][0]} className={link}>
            {LINKS[2][1]}
          </NavLink>
          <NavLink to={LINKS[3][0]} className={link}>
            {LINKS[3][1]}
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
