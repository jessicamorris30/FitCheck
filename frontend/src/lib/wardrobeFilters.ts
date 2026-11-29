import { CATEGORIES, categoryLabel, isCategory } from './categories'
import type { ClothingCategory, ClothingItem } from '../types'

/**
 * Wardrobe search and filters (Phase 9.4). All of it runs in the browser on the clothes already
 * loaded, so typing and tapping chips is instant. Everything lives in the page address
 * (?category=TOP&q=black&color=navy&tag=work&sort=name), so Back, refresh and links keep it.
 */

export type WardrobeSort = 'newest' | 'oldest' | 'name'

export const SORTS: { value: WardrobeSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'A to Z' },
]

export interface WardrobeQuery {
  category: ClothingCategory | null
  q: string
  /** Lower-case colours; an item matches if it has any of them. */
  colors: string[]
  /** Lower-case tags; an item matches if it has any of them. */
  tags: string[]
  sort: WardrobeSort
}

export function readQuery(params: URLSearchParams): WardrobeQuery {
  const raw = params.get('category')
  const sort = params.get('sort')
  return {
    category: isCategory(raw) ? raw : null,
    q: params.get('q') ?? '',
    colors: params.getAll('color').map((c) => c.toLowerCase()),
    tags: params.getAll('tag').map((t) => t.toLowerCase()),
    sort: sort === 'oldest' || sort === 'name' ? sort : 'newest',
  }
}

export function writeQuery(query: WardrobeQuery): URLSearchParams {
  const params = new URLSearchParams()
  if (query.category) params.set('category', query.category)
  if (query.q) params.set('q', query.q)
  query.colors.forEach((c) => params.append('color', c))
  query.tags.forEach((t) => params.append('tag', t))
  if (query.sort !== 'newest') params.set('sort', query.sort)
  return params
}

/** How many of the panel's filters are on (for the badge on the funnel). */
export function activeFilterCount(query: WardrobeQuery): number {
  return query.colors.length + query.tags.length + (query.sort !== 'newest' ? 1 : 0)
}

/** Everything a search can match: name, colour, tags and the category (singular and plural). */
function searchText(item: ClothingItem): string {
  const plural = CATEGORIES.find((c) => c.value === item.category)?.label ?? ''
  return [item.name, item.color ?? '', ...item.tags, categoryLabel(item.category), plural].join(' ').toLowerCase()
}

/** The items to show, in order. Every typed word must match somewhere ("black boots"). */
export function applyQuery(items: ClothingItem[], query: WardrobeQuery): ClothingItem[] {
  const words = query.q.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = items.filter(
    (item) =>
      (!query.category || item.category === query.category) &&
      (query.colors.length === 0 || query.colors.includes((item.color ?? '').toLowerCase())) &&
      (query.tags.length === 0 || item.tags.some((t) => query.tags.includes(t.toLowerCase()))) &&
      words.every((w) => searchText(item).includes(w)),
  )
  const byDate = (a: ClothingItem, b: ClothingItem) => a.createdAt.localeCompare(b.createdAt)
  if (query.sort === 'oldest') return shown.sort(byDate)
  if (query.sort === 'name') return shown.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  return shown.sort((a, b) => byDate(b, a))
}

/** The colours and tags in this wardrobe (for the filter panel), most used first. */
export function filterOptions(items: ClothingItem[]): { colors: string[]; tags: string[] } {
  const count = (values: string[]) => {
    const counts = new Map<string, number>()
    values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([v]) => v)
  }
  return {
    colors: count(items.map((i) => (i.color ?? '').trim().toLowerCase()).filter(Boolean)),
    tags: count(items.flatMap((i) => i.tags.map((t) => t.trim().toLowerCase())).filter(Boolean)),
  }
}
