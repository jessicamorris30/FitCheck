import { useCallback, useEffect, useState } from 'react'
import { parseApiError } from '../api/errors'
import { createOutfitCategory, listOutfitCategories } from '../api/outfitCategories'
import type { OutfitCategory } from '../types'

/**
 * Your outfit categories, loaded once per page, plus `create` (which adds the new one to the list).
 * `reload` fetches them again (e.g. after renaming or deleting in the manage dialog).
 */
export function useOutfitCategories() {
  const [categories, setCategories] = useState<OutfitCategory[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    listOutfitCategories()
      .then((list) => {
        if (!cancelled) {
          setCategories(list)
          setError(null)
        }
      })
      .catch((err) => !cancelled && setError(parseApiError(err).message))
    return () => {
      cancelled = true
    }
  }, [version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  /** Creates a category; resolves to it, or rejects with the API error (e.g. 409 name taken). */
  const create = useCallback(async (name: string) => {
    const made = await createOutfitCategory(name)
    setCategories((list) => [...(list ?? []), made])
    return made
  }, [])

  return { categories, error, reload, create }
}
