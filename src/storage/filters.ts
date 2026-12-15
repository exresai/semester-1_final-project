import type { CategoryFilter } from '../domain/catalog.ts'
import { isCategory } from '../models/guards.ts'
import { isRecord } from '../domain/validation.ts'

export const FILTERS_KEY = 'teamplay-club:filters'

export interface SavedFilters {
    query: string
    category: CategoryFilter
}

function isSavedFilters(value: unknown): value is SavedFilters {
    if (!isRecord(value)) return false

    return (
        typeof value.query === 'string' &&
        (value.category === 'all' || isCategory(value.category))
    )
}

export function saveFilters(filters: SavedFilters): void {
    sessionStorage.setItem(FILTERS_KEY, JSON.stringify(filters))
}

export function loadFilters(): SavedFilters | null {
    const content = sessionStorage.getItem(FILTERS_KEY)

    if (content === null) return null

    const parsed: unknown = JSON.parse(content)

    if (!isSavedFilters(parsed)) {
        throw new Error('Некорректные данные сохранённых фильтров.')
    }

    return parsed
}

export function removeFilters(): void {
    sessionStorage.removeItem(FILTERS_KEY)
}