import type { Booking, Item } from '../models/types.ts'
import { MIN_BOOKING_QUANTITY, MAX_BOOKING_QUANTITY } from './constants.ts'

export function countTakenSeats(
    bookings: readonly Booking[],
    itemId: string,
): number {
    return bookings
        .filter(booking => booking.itemId === itemId && booking.status === 'active')
        .reduce((sum, booking) => sum + booking.quantity, 0)
}

export function getFreeSeats(
    item: Item,
    bookings: readonly Booking[],
): number {
    return item.capacity - countTakenSeats(bookings, item.id)
}

export function isValidQuantity(quantity: unknown): quantity is number {
    return (
        typeof quantity === 'number' &&
        Number.isInteger(quantity) &&
        quantity >= MIN_BOOKING_QUANTITY &&
        quantity <= MAX_BOOKING_QUANTITY
    )
}

export function canBook(
    item: Item,
    bookings: readonly Booking[],
    quantity: unknown,
): boolean {
    return (
        isValidQuantity(quantity) &&
        quantity <= getFreeSeats(item, bookings)
    )
}