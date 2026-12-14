import { readFile } from 'node:fs/promises'
import type { Item, Booking } from '../src/models/types.ts'
import { isItem, isBooking } from '../src/models/guards.ts'
import { isRecord } from '../src/domain/validation.ts'
import { getFreeSeats } from '../src/domain/availability.ts'
import { dataFile } from './paths.ts'

export interface StoreData {
    items: Item[]
    bookings: Booking[]
}

function parseStore(value: unknown): StoreData {
    if (!isRecord(value)) {
        throw new Error('Некорректная структура хранилища.')
    }

    const { items, bookings } = value

    if (!Array.isArray(items) || !items.every(isItem)) {
        throw new Error('Некорректные данные каталога.')
    }

    if (!Array.isArray(bookings) || !bookings.every(isBooking)) {
        throw new Error('Некорректные данные заявок.')
    }

    const itemIds = new Set(items.map(item => item.id))
    const bookingIds = new Set(bookings.map(booking => booking.id))

    if (itemIds.size !== items.length) {
        throw new Error('Обнаружены повторяющиеся ID тренировок.')
    }

    if (bookingIds.size !== bookings.length) {
        throw new Error('Обнаружены повторяющиеся ID заявок.')
    }

    if (bookings.some(booking => !itemIds.has(booking.itemId))) {
        throw new Error('Заявка ссылается на несуществующую тренировку.')
    }

    if (items.some(item => 'remaining' in item)) {
        throw new Error('Остаток не должен храниться в файле.')
    }

    if (items.some(item => getFreeSeats(item, bookings) < 0)) {
        throw new Error('Превышена вместимость тренировки.')
    }

    return { items, bookings }
}

async function read(): Promise<StoreData> {
    const content = await readFile(dataFile, 'utf8')
    const parsed: unknown = JSON.parse(content)

    return parseStore(parsed)
}