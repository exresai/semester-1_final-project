import type { Item, ItemWithRemaining, Booking, Category } from './types.ts'
import { MIN_ITEM_CAPACITY, MAX_ITEM_CAPACITY } from '../domain/constants.ts'
import { isRecord, validateBookingInput } from '../domain/validation.ts'

export function isCategory(value: unknown): value is Category {
    return (
        value === 'tactics' ||
        value === 'basics' ||
        value === 'match-analysis'
    )
}

export function isItem(value: unknown): value is Item {
    if (!isRecord(value)) return false

    return (
        typeof value.id === 'string' &&
        value.id.trim().length > 0 &&
        typeof value.title === 'string' &&
        value.title.trim().length >= 3 &&
        value.title.trim().length <= 80 &&
        isCategory(value.category) &&
        typeof value.description === 'string' &&
        value.description.length >= 40 &&
        value.description.length <= 400 &&
        typeof value.feature === 'string' &&
        value.feature.trim().length >= 1 &&
        value.feature.length <= 80 &&
        typeof value.capacity === 'number' &&
        Number.isInteger(value.capacity) &&
        value.capacity >= MIN_ITEM_CAPACITY &&
        value.capacity <= MAX_ITEM_CAPACITY
    )
}

export function isItemWithRemaining(value: unknown): value is ItemWithRemaining {
    if (!isRecord(value) || !isItem(value)) return false

    return (
        typeof value.remaining === 'number' &&
        Number.isInteger(value.remaining) &&
        value.remaining >= 0 &&
        value.remaining <= value.capacity
    )
}

function isValidCreatedAt(value: unknown): value is string {
    if (typeof value !== 'string') return false

    const date = new Date(value)

    return (
        Number.isFinite(date.getTime()) &&
        date.toISOString() === value
    )
}

export function isBooking(value: unknown): value is Booking {
    if (!isRecord(value)) return false

    const result = validateBookingInput({
        itemId: value.itemId,
        name: value.name,
        email: value.email,
        quantity: value.quantity,
        comment: value.comment,
    })

    return (
        result.ok &&
        typeof value.id === 'string' &&
        value.id.trim().length > 0 &&
        value.name === result.data.name &&
        value.email === result.data.email &&
        typeof value.comment === 'string' &&
        (value.status === 'active' || value.status === 'cancelled') &&
        isValidCreatedAt(value.createdAt)
    )
}