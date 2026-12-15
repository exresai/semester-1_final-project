import { createServer } from 'node:http'
import { HttpError, sendError } from './http.ts'
import { route } from './routes.ts'
import { initializeStore } from './store.ts'

const PORT = Number(process.env.PORT ?? 3005)
const HOST = process.env.HOST ?? '127.0.0.1'

const server = createServer((req, res) => {
    void (async () => {
        try {
            const url = new URL(req.url ?? '/', 'http://localhost')

            await route(req, res, url)
        } catch (error) {
            if (res.destroyed || res.writableEnded) return

            if (error instanceof HttpError) {
                sendError(res, error)
                return
            }

            console.error('Ошибка сервера:', error)

            sendError(
                res,
                new HttpError(500, 'STORAGE_ERROR', 'Не удалось прочитать или сохранить данные.'),
            )
        }
    })()
})

server.requestTimeout = 15_000

server.on('error', error => {
    console.error('Не удалось запустить сервер:', error.message)
    process.exitCode = 1
})

try {
    await initializeStore()

    server.listen(PORT, HOST, () => {
        console.log(`API запущен: http://${HOST}:${PORT}/api/items`)
    })
} catch (error) {
    console.error('Ошибка инициализации хранилища:', error)
    process.exitCode = 1
}