import { readFile, writeFile, rename, rm, unlink, mkdir, stat } from 'node:fs/promises'
import type { Item, Booking } from '../src/models/types.ts'
import { isItem, isBooking } from '../src/models/guards.ts'
import { isRecord } from '../src/domain/validation.ts'
import { getFreeSeats } from '../src/domain/availability.ts'
import { dataDir, dataFile, seedFile, failFile } from './paths.ts'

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

async function write(data: StoreData): Promise<void> {
    parseStore(data)

    try {
        await unlink(failFile)
        throw new Error('Учебный отказ записи.')
    } catch (error) {
        if (!isRecord(error) || error.code !== 'ENOENT') {
            throw error
        }
    }

    const temporary = dataFile + '.tmp'

    try {
        await writeFile(
            temporary,
            JSON.stringify(data, null, 2) + '\n',
            'utf8',
        )
        await rename(temporary, dataFile)
    } catch (error) {
        await rm(temporary, { force: true }).catch(() => undefined)
        throw error
    }
}

let tail: Promise<unknown> = Promise.resolve()

function serial<T>(action: () => Promise<T>): Promise<T> {
    const next = tail.then(action)

    tail = next.catch(() => undefined)

    return next
}

export const store = {
    list: (): Promise<StoreData> => serial(read),

    edit: <T>(
        change: (draft: StoreData) => T | Promise<T>,
    ): Promise<T> =>
        serial(async () => {
            const draft = await read()
            const before = JSON.stringify(draft)
            const result = await change(draft)

            if (JSON.stringify(draft) !== before) {
                await write(draft)
            }

            return result
        }),
}

async function readSeed(): Promise<StoreData> {
    const content = await readFile(seedFile, 'utf8')
    const parsed: unknown = JSON.parse(content)

    return parseStore(parsed)
}

export async function initializeStore(): Promise<void> {
    await mkdir(dataDir, { recursive: true })

    try {
        await stat(dataFile)
        return
    } catch (error) {
        if (!isRecord(error) || error.code !== 'ENOENT') {
            throw error
        }
    }

    const seed = await readSeed()

    await write(seed)

    console.log('Хранилище инициализировано.')
}

export async function resetStore(): Promise<void> {
    const seed = await readSeed()

    await mkdir(dataDir, { recursive: true })
    await rm(failFile, { force: true })
    await write(seed)
}