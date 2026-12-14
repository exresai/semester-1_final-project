import type { BookingInput } from '../models/types.ts'
import { MIN_NAME_LENGTH, MAX_NAME_LENGTH, MAX_EMAIL_LENGTH, MAX_COMMENT_LENGTH } from './constants.ts'
import { isValidQuantity } from './availability.ts'

export type ValidationResult =
    | { ok: true; data: BookingInput & { comment: string } }
    | { ok: false; field: keyof BookingInput | 'form'; message: string }

export function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isValidEmail(email: string): boolean {
    return (
        email.length <= MAX_EMAIL_LENGTH && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)
    )
}

export function validateBookingInput(value: unknown): ValidationResult {
    if (!isRecord(value)) {
        return {
            ok: false,
            field: 'form',
            message: 'Ожидается объект с данными заявки.',
        }
    }

    const allowedFields = ['itemId', 'name', 'email', 'quantity', 'comment']

    if (Object.keys(value).some(key => !allowedFields.includes(key))) {
        return {
            ok: false,
            field: 'form',
            message: 'Запрос содержит неизвестные поля.',
        }
    }

    const { itemId, name, email, quantity, comment } = value

    if (typeof itemId !== 'string' || itemId.trim() === '') {
        return {
            ok: false,
            field: 'itemId',
            message: 'Выберите тренировку.',
        }
    }

    if (typeof name !== 'string' || name.trim().length < MIN_NAME_LENGTH || name.trim().length > MAX_NAME_LENGTH) {
        return {
            ok: false,
            field: 'name',
            message: 'Имя должно содержать от 2 до 60 символов.',
        }
    }

    if (typeof email !== 'string' || !isValidEmail(email.trim())) {
        return {
            ok: false,
            field: 'email',
            message: 'Укажите корректный email.',
        }
    }

    if (!isValidQuantity(quantity)) {
        return {
            ok: false,
            field: 'quantity',
            message: 'Количество мест должно быть целым числом от 1 до 5.',
        }
    }

    if (comment !== undefined && (typeof comment !== 'string' || comment.length > MAX_COMMENT_LENGTH)) {
        return {
            ok: false,
            field: 'comment',
            message: 'Комментарий должен содержать не более 200 символов.',
        }
    }

    return {
        ok: true,
        data: {
            itemId,
            name: name.trim(),
            email: email.trim(),
            quantity,
            comment: comment ?? '',
        },
    }
}

export function parseQuantity(value: unknown): number | null {
    if (typeof value !== 'string') {
        return null
    }

    const trimmed = value.trim()

    if (trimmed === '' || !/^\d+$/.test(trimmed)) {
        return null
    }

    const quantity = Number(trimmed)

    return isValidQuantity(quantity) ? quantity : null
}

export function parseBookingForm(
    formData: FormData,
    itemId: string | null,
): ValidationResult {
    const quantity = parseQuantity(formData.get('quantity'))

    return validateBookingInput({
        itemId,
        name: formData.get('name'),
        email: formData.get('email'),
        quantity,
        comment: formData.get('comment') ?? undefined,
    })
}