import { useContext, useEffect, useRef } from 'react'
import { AddItemContext } from '../context/AddItemContext'
import type { ClothingItem } from '../types'

/** Open the Add Item popup from anywhere inside the logged-in layout. */
export function useAddItem() {
  const ctx = useContext(AddItemContext)
  if (!ctx) throw new Error('useAddItem must be used inside <AddItemProvider>')
  return ctx.openAddItem
}

/** Run `onAdded` whenever an item is added through the popup (while this component is on screen). */
export function useOnItemAdded(onAdded: (item: ClothingItem) => void) {
  const ctx = useContext(AddItemContext)
  if (!ctx) throw new Error('useOnItemAdded must be used inside <AddItemProvider>')
  // Always call the newest callback without re-subscribing on every render.
  const latest = useRef(onAdded)
  useEffect(() => {
    latest.current = onAdded
  })
  const { subscribe } = ctx
  useEffect(() => subscribe((item) => latest.current(item)), [subscribe])
}
