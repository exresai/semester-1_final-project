import { isRecord } from '../domain/validation.ts'

export const DRAFT_KEY = 'teamplay-club:draft:defense'

export interface BookingDraft {
    itemId: string | null
    name: string
    email: string
    quantity: string
    comment: string
}

function isBookingDraft(value: unknown): value is BookingDraft {
    if (!isRecord(value)) return false

    return (
        (value.itemId === null || typeof value.itemId === 'string') &&
        typeof value.name === 'string' &&
        typeof value.email === 'string' &&
        typeof value.quantity === 'string' &&
        typeof value.comment === 'string'
    )
}

export function saveDraft(draft: BookingDraft): void {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft))
}

export function loadDraft(): BookingDraft | null {
    const content = localStorage.getItem(DRAFT_KEY)

    if (content === null) return null

    const parsed: unknown = JSON.parse(content)

    if (!isBookingDraft(parsed)) {
        throw new Error('Некорректные данные черновика.')
    }

    return parsed
}

export function removeDraft(): void {
    localStorage.removeItem(DRAFT_KEY)
}