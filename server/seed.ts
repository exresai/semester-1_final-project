import { resetStore } from './store.ts'

try {
    await resetStore()
    console.log('Начальные данные восстановлены.')
} catch (error) {
    console.error('Не удалось восстановить данные:', error)
    process.exitCode = 1
}