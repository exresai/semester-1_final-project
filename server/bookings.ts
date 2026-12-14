import type { Booking } from '../src/models/types.ts'
import { store } from './store.ts'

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