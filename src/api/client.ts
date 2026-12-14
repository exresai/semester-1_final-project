import { isRecord } from '../domain/validation.ts'
import type { ItemWithRemaining, Booking, BookingInput } from '../models/types.ts'
import { isItemWithRemaining, isBooking } from '../models/guards.ts'

export class ApiError extends Error {
    status: number
    code: string

    constructor(status: number, code: string, message: string) {
        super(message)

        this.name = 'ApiError'
        this.status = status
        this.code = code
    }
}

export async function request(
    path: string,
    options?: RequestInit,
): Promise<unknown> {
    let response: Response
    let text: string

    try {
        response = await fetch(path, options)
        text = await response.text()
    } catch {
        throw new Error('Нет связи с сервером. Восстановите связь и обновите данные перед повтором действия.')
    }

    let body: unknown

    try {
        body = JSON.parse(text)
    } catch {
        body = null
    }

    if (!response.ok) {
        const error = isRecord(body) ? body.error : null
        const code = isRecord(error) && typeof error.code === 'string' ? error.code : 'HTTP_ERROR'
        const message = isRecord(error) && typeof error.message === 'string' ? error.message : `Ошибка HTTP ${response.status}.`

        throw new ApiError(response.status, code, message)
    }

    if (body === null) {
        throw new Error('Сервер вернул некорректный ответ. Обновите данные перед повтором действия.')
    }

    return body
}

export async function getItems(): Promise<ItemWithRemaining[]> {
    const body = await request('/api/items')

    if (!Array.isArray(body) || !body.every(isItemWithRemaining)) {
        throw new Error('Сервер вернул некорректный каталог тренировок.')
    }

    return body
}

export async function getItem(id: string): Promise<ItemWithRemaining> {
    const body = await request(`/api/items/${encodeURIComponent(id)}`)

    if (!isItemWithRemaining(body)) {
        throw new Error('Сервер вернул некорректные данные тренировки.')
    }

    return body
}

export async function getBookings(): Promise<Booking[]> {
    const body = await request('/api/bookings')

    if (!Array.isArray(body) || !body.every(isBooking)) {
        throw new Error('Сервер вернул некорректный список заявок.')
    }

    return body
}

export async function createBooking(input: BookingInput): Promise<Booking> {
    const body = await request('/api/bookings', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(input),
    })

    if (!isBooking(body)) {
        throw new Error('Сервер вернул некорректную заявку. Обновите данные перед повтором действия.')
    }

    return body
}

export async function cancelBooking(id: string): Promise<Booking> {
    const body = await request(
        `/api/bookings/${encodeURIComponent(id)}`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                status: 'cancelled',
            }),
        },
    )

    if (!isBooking(body)) {
        throw new Error('Сервер вернул некорректную заявку. Обновите данные перед повтором действия.')
    }

    return body
}