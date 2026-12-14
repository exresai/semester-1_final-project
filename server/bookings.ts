import type { Booking } from '../src/models/types.ts'
import { store } from './store.ts'
import { randomUUID } from 'node:crypto'
import { isRecord, validateBookingInput } from '../src/domain/validation.ts'
import { getFreeSeats } from '../src/domain/availability.ts'
import { HttpError } from './http.ts'

export async function listBookings(): Promise<Booking[]> {
    const { bookings } = await store.list()

    return [...bookings].sort((a, b) => {
        const byDate = Date.parse(b.createdAt) - Date.parse(a.createdAt)

        if (byDate !== 0) {
            return byDate
        }

        return a.id.localeCompare(b.id)
    })
}

export async function createBooking(body: unknown): Promise<Booking> {
    const result = validateBookingInput(body)

    if (!result.ok) {
        throw new HttpError(400, 'VALIDATION_ERROR', result.message)
    }

    const input = result.data

    return store.edit(draft => {
        const item = draft.items.find(item => item.id === input.itemId)

        if (!item) {
            throw new HttpError(404, 'NOT_FOUND', 'Тренировка не найдена.')
        }

        const remaining = getFreeSeats(item, draft.bookings)

        if (input.quantity > remaining) {
            throw new HttpError(409, 'CAPACITY_EXCEEDED', `Недостаточно свободных мест. Доступно: ${remaining}.`)
        }

        const booking: Booking = {
            id: randomUUID(),
            itemId: input.itemId,
            name: input.name,
            email: input.email,
            quantity: input.quantity,
            comment: input.comment,
            status: 'active',
            createdAt: new Date().toISOString(),
        }

        draft.bookings.push(booking)

        return booking
    })
}

export async function cancelBooking(
    id: string,
    body: unknown,
): Promise<Booking> {
    if (!isRecord(body) || Object.keys(body).length !== 1 || body.status !== 'cancelled'
    ) {
        throw new HttpError(400, 'VALIDATION_ERROR', 'Для отмены заявки необходимо передать только status: cancelled.')
    }

    return store.edit(draft => {
        const booking = draft.bookings.find(booking => booking.id === id)

        if (!booking) {
            throw new HttpError(404, 'NOT_FOUND', 'Заявка не найдена.')
        }

        if (booking.status === 'cancelled') {
            return booking
        }

        booking.status = 'cancelled'

        return booking
    })
}