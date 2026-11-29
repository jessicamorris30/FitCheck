import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import UploadClothingModal from '../components/wardrobe/UploadClothingModal'
import type { ClothingItem } from '../types'

type Listener = (item: ClothingItem) => void

export interface AddItemContextValue {
  /** Opens the Add Item popup over the current page. */
  openAddItem: () => void
  /** Get told about every item added (the wardrobe uses it to show the new item at once). */
  subscribe: (listener: Listener) => () => void
}

// oxlint-disable-next-line react/only-export-components
export const AddItemContext = createContext<AddItemContextValue | null>(null)

/**
 * The Add Item popup (Phase 9.3), available on every logged-in page: the bottom bar's + opens it
 * wherever you are. After adding, a short "added" note appears with a link to the item, and any
 * page that subscribed (the wardrobe) shows the new item straight away.
 */
export function AddItemProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [added, setAdded] = useState<ClothingItem | null>(null)
  const listeners = useRef(new Set<Listener>())

  const openAddItem = useCallback(() => setOpen(true), [])
  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener)
    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  const handleUploaded = useCallback((item: ClothingItem) => {
    listeners.current.forEach((l) => l(item))
    setAdded(item)
  }, [])

  // The "added" note goes away by itself after a few seconds.
  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(null), 6000)
    return () => clearTimeout(timer)
  }, [added])

  const value = useMemo(() => ({ openAddItem, subscribe }), [openAddItem, subscribe])

  return (
    <AddItemContext.Provider value={value}>
      {children}
      {/* Only rendered while open, so each opening starts with an empty form. */}
      {open && <UploadClothingModal onClose={() => setOpen(false)} onUploaded={handleUploaded} />}
      {/* Just under the top bar, so it never covers the bottom bar's + (to add another one). */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4 sm:top-24 lg:top-28">
        {added && (
          <p className="pointer-events-auto flex items-center gap-3 rounded-full border border-gray-300 bg-white py-2 pr-2 pl-5 shadow-lg">
            <span>
              <strong className="font-semibold">{added.name}</strong> added to your wardrobe
            </span>
            <Link
              to={`/wardrobe/${added.id}`}
              onClick={() => setAdded(null)}
              className="bg-brand-strong rounded-full px-4 py-1.5 text-sm font-semibold"
            >
              View
            </Link>
          </p>
        )}
      </div>
    </AddItemContext.Provider>
  )
}
