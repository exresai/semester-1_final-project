import type { ItemWithRemaining } from '../models/types.ts'
import type { CategoryFilter } from './catalog.ts'

export function filterItems(
    items: readonly ItemWithRemaining[],
    query: string,
    category: CategoryFilter,
): ItemWithRemaining[] {
    const normalizedQuery = query.trim().toLowerCase()

    return items.filter(item => {
        const matchesQuery = item.title.toLowerCase().includes(normalizedQuery) || item.description.toLowerCase().includes(normalizedQuery)

        const matchesCategory = category === 'all' || item.category === category

        return matchesQuery && matchesCategory
    })
}