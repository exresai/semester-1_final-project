import type { Item, Booking, ItemWithRemaining } from '../src/models/types.ts'
import { getFreeSeats } from '../src/domain/availability.ts'
import { store } from './store.ts'
import { HttpError } from './http.ts'

function withRemaining(
    item: Item,
    bookings: readonly Booking[],
): ItemWithRemaining {
    return {
        ...item,
        remaining: getFreeSeats(item, bookings),
    }
}

export async function listItems(): Promise<ItemWithRemaining[]> {
    const { items, bookings } = await store.list()

    return items.map(item => withRemaining(item, bookings))
}

export async function getItem(id: string): Promise<ItemWithRemaining> {
    const { items, bookings } = await store.list()
    const item = items.find(item => item.id === id)

    if (!item) {
        throw new HttpError(404, 'NOT_FOUND', 'Тренировка не найдена.')
    }

    return withRemaining(item, bookings)
}