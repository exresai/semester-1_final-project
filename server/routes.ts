import type { IncomingMessage, ServerResponse } from 'node:http'
import { HttpError, readJson, sendJson } from './http.ts'
import { listItems, getItem } from './items.ts'
import { listBookings, createBooking, cancelBooking } from './bookings.ts'

function methodNotAllowed(allow: string): never {
    throw new HttpError(405, 'METHOD_NOT_ALLOWED', 'HTTP-метод не поддерживается для этого маршрута.', { Allow: allow })
}

function decodeId(value: string): string {
    try {
        return decodeURIComponent(value)
    } catch {
        throw new HttpError(404, 'NOT_FOUND', 'Некорректный идентификатор.')
    }
}

export async function route(
    req: IncomingMessage,
    res: ServerResponse,
    url: URL,
): Promise<void> {
    const path = url.pathname
    const method = req.method

    if (path === '/api/items') {
        if (method !== 'GET') {
            methodNotAllowed('GET')
        }

        sendJson(res, 200, await listItems())
        return
    }

    const itemMatch = /^\/api\/items\/([^/]+)$/.exec(path)

    if (itemMatch) {
        if (method !== 'GET') {
            methodNotAllowed('GET')
        }

        const id = decodeId(itemMatch[1])

        sendJson(res, 200, await getItem(id))
        return
    }

    if (path === '/api/bookings') {
        if (method === 'GET') {
            sendJson(res, 200, await listBookings())
            return
        }

        if (method === 'POST') {
            const body = await readJson(req)
            const booking = await createBooking(body)

            sendJson(res, 201, booking)
            return
        }

        methodNotAllowed('GET, POST')
    }

    const bookingMatch = /^\/api\/bookings\/([^/]+)$/.exec(path)

    if (bookingMatch) {
        if (method !== 'PATCH') {
            methodNotAllowed('PATCH')
        }

        const body = await readJson(req)
        const id = decodeId(bookingMatch[1])
        const booking = await cancelBooking(id, body)

        sendJson(res, 200, booking)
        return
    }

    throw new HttpError(404, 'NOT_FOUND', 'Маршрут не найден.')
}