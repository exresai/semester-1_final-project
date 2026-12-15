import type { IncomingMessage, ServerResponse } from 'node:http'

export class HttpError extends Error {
    status: number
    code: string
    headers: Record<string, string>

    constructor(
        status: number,
        code: string,
        message: string,
        headers: Record<string, string> = {},
    ) {
        super(message)

        this.name = 'HttpError'
        this.status = status
        this.code = code
        this.headers = headers
    }
}

export function sendJson(
    res: ServerResponse,
    status: number,
    body: unknown,
    headers: Record<string, string> = {},
): void {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...headers,
    })

    res.end(JSON.stringify(body))
}

export async function readJson(req: IncomingMessage): Promise<unknown> {
    const mediaType = req.headers['content-type']?.split(';')[0].trim().toLowerCase()

    if (mediaType !== 'application/json') {
        req.resume()

        throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Отправьте Content-Type: application/json.')
    }

    let text = ''

    req.setEncoding('utf8')

    for await (const chunk of req) {
        if (typeof chunk === 'string') {
            text += chunk
        }
    }

    try {
        const parsed: unknown = JSON.parse(text)

        return parsed
    } catch {
        throw new HttpError(400, 'INVALID_JSON', 'Тело запроса должно быть корректным JSON.')
    }
}

export function sendError(
    res: ServerResponse,
    error: HttpError,
): void {
    sendJson(
        res,
        error.status,
        {
            error: {
                code: error.code,
                message: error.message,
            },
        },
        error.headers,
    )
}