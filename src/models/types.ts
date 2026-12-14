export type Category = 'tactics' | 'basics' | 'match-analysis'
export type BookingStatus = 'active' | 'cancelled'

export interface Item {
    id: string
    title: string
    category: Category
    description: string
    feature: string
    capacity: number
}

export interface ItemWithRemaining extends Item {
    remaining: number
}

export interface Booking {
    id: string
    itemId: string
    name: string
    email: string
    quantity: number
    comment: string
    status: BookingStatus
    createdAt: string
}

export interface BookingInput {
    itemId: string
    name: string
    email: string
    quantity: number
    comment?: string
}