import type { Category } from '../models/types.ts'

export const CLUB_NAME = 'TeamPlay Club'

export const FEATURE_LABEL = 'Игра'

export const BOOKING_UNIT = 'место на тренировке'

export const CATEGORIES: readonly Category[] = [
    'tactics',
    'basics',
    'match-analysis',
]

export const CATEGORY_LABELS: Record<Category, string> = {
    tactics: 'Тактики',
    basics: 'Основы',
    'match-analysis': 'Разбор матчей',
}

export type CategoryFilter = Category | 'all'