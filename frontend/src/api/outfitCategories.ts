import type { OutfitCategory } from '../types'
import { api } from './client'

// Your own outfit categories, under /api/outfit-categories (docs/API.md, Phase 9.5).

/** Max length of a category name (matches the backend). */
export const MAX_CATEGORY_NAME = 40

/** Your categories in order, each with how many outfits are in it. */
export async function listOutfitCategories(): Promise<OutfitCategory[]> {
  const { data } = await api.get<OutfitCategory[]>('/outfit-categories')
  return data
}

/** 409 if you already have one by that name (capitals don't count). */
export async function createOutfitCategory(name: string): Promise<OutfitCategory> {
  const { data } = await api.post<OutfitCategory>('/outfit-categories', { name })
  return data
}

export async function renameOutfitCategory(id: string, name: string): Promise<OutfitCategory> {
  const { data } = await api.patch<OutfitCategory>(`/outfit-categories/${id}`, { name })
  return data
}

/** The outfits in it are kept. */
export async function deleteOutfitCategory(id: string): Promise<void> {
  await api.delete(`/outfit-categories/${id}`)
}
