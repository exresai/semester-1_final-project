import type { ItemWithRemaining, Booking, BookingInput, BookingStatus } from '../models/types.ts'
import { getItems, getItem, getBookings, createBooking, cancelBooking } from '../api/client.ts'
import { ItemCard } from '../components/item-card.ts'
import { filterItems } from '../domain/filters.ts'
import type { CategoryFilter } from '../domain/catalog.ts'
import { isCategory } from '../models/guards.ts'
import { CATEGORY_LABELS, FEATURE_LABEL } from '../domain/catalog.ts'
import { isRecord, parseBookingForm } from '../domain/validation.ts'
import { saveDraft, loadDraft, removeDraft } from '../storage/draft.ts'
import { saveFilters, loadFilters, removeFilters } from '../storage/filters.ts'

const catalogList = find<HTMLDivElement>('#catalog-list')
const catalogCount = find<HTMLParagraphElement>('#catalog-count')
const catalogStatus = find<HTMLParagraphElement>('#catalog-status')
const filtersStatus = find<HTMLParagraphElement>('#filters-status')

const reload = find<HTMLButtonElement>('#reload')
const search = find<HTMLInputElement>('#search')
const category = find<HTMLSelectElement>('#category')

const resetFilters = find<HTMLButtonElement>('#reset-filters')
const itemDetails = find<HTMLDivElement>('#item-details')
const selectedItem = find<HTMLParagraphElement>('#selected-item')

const bookingsList = find<HTMLDivElement>('#bookings-list')

const historyStatus = find<HTMLParagraphElement>('#history-status')

const form = find<HTMLFormElement>('#booking-form')
const bookingFields = find<HTMLFieldSetElement>('#booking-fields')
const submitButton = find<HTMLButtonElement>('#submit-booking')
const saveDraftButton = find<HTMLButtonElement>('#save-draft')
const clearFormButton = find<HTMLButtonElement>('#clear-form')
const bookingStatus = find<HTMLParagraphElement>('#booking-status')

const nameInput = find<HTMLInputElement>('#name')
const emailInput = find<HTMLInputElement>('#email')
const quantityInput = find<HTMLInputElement>('#quantity')
const commentInput = find<HTMLTextAreaElement>('#comment')
const commentCount = find<HTMLSpanElement>('#comment-count')

const formFields = {
    name: nameInput,
    email: emailInput,
    quantity: quantityInput,
    comment: commentInput,
}

const formErrors = {
    name: find<HTMLParagraphElement>('#name-error'),
    email: find<HTMLParagraphElement>('#email-error'),
    quantity: find<HTMLParagraphElement>('#quantity-error'),
    comment: find<HTMLParagraphElement>('#comment-error'),
}

function find<T extends HTMLElement>(selector: string): T {
    const element = document.querySelector<T>(selector)

    if (!element) {
        throw new Error(`Проверьте index.html: не найден ${selector}`)
    }

    return element
}

interface AppState {
    items: ItemWithRemaining[]
    selectedItemId: string | null
    query: string
    category: CategoryFilter
    busy: boolean
    loaded: boolean
    bookings: Booking[]
    bookingsLoaded: boolean
}

const state: AppState = {
    items: [],
    selectedItemId: null,
    query: '',
    category: 'all',
    busy: false,
    loaded: false,
    bookings: [],
    bookingsLoaded: false
}

function reason(error: unknown): string {
    return error instanceof Error ? error.message : 'Неизвестная ошибка.'
}

function showCatalogStatus(text: string, isError = false): void {
    catalogStatus.textContent = text
    catalogStatus.classList.toggle('error', isError)
}

function updateFormControls(): void {
    const hasSelectedItem = state.items.some(
        item => item.id === state.selectedItemId,
    )

    bookingFields.disabled = state.busy

    submitButton.disabled = state.busy || !state.loaded || !hasSelectedItem
}

function setBusy(value: boolean): void {
    state.busy = value
    reload.disabled = value

    updateFormControls()

    const buttons = bookingsList.querySelectorAll<HTMLButtonElement>(
        '[data-cancel-id]',
    )

    for (const button of buttons) {
        const booking = state.bookings.find(
            booking => booking.id === button.dataset.cancelId,
        )

        button.disabled = value || !booking || booking.status === 'cancelled'
    }
}

function renderCatalog(): void {
    catalogList.replaceChildren()

    const filteredItems = filterItems(
        state.items,
        state.query,
        state.category,
    )

    catalogCount.textContent = `Найдено: ${filteredItems.length} из ${state.items.length}`

    if (filteredItems.length === 0) {
        if (state.loaded) {
            const message = document.createElement('p')

            message.textContent = state.items.length === 0 ? 'Каталог тренировок пуст.' : 'Тренировки не найдены. Измените запрос или сбросьте фильтры.'

            catalogList.append(message)
        }

        return
    }

    for (const item of filteredItems) {
        const card = new ItemCard()

        card.item = item
        card.selected = item.id === state.selectedItemId
        card.dataset.testid = 'item-card'
        card.dataset.itemId = item.id

        catalogList.append(card)
    }
}

function renderDetails(): void {
    itemDetails.replaceChildren()

    const item = state.items.find(
        item => item.id === state.selectedItemId,
    )

    if (!item) {
        const message = document.createElement('p')
        message.textContent = 'Выберите тренировку из каталога.'

        itemDetails.append(message)
        selectedItem.textContent = 'Тренировка не выбрана.'

        return
    }

    const title = document.createElement('h3')
    title.textContent = item.title

    const category = document.createElement('p')
    category.textContent = `Категория: ${CATEGORY_LABELS[item.category]}`

    const feature = document.createElement('p')
    feature.textContent = `${FEATURE_LABEL}: ${item.feature}`

    const description = document.createElement('p')
    description.textContent = item.description

    const availability = document.createElement('p')
    availability.textContent = `Свободно мест: ${item.remaining} из ${item.capacity}`

    itemDetails.append(
        title,
        category,
        feature,
        description,
        availability,
    )

    selectedItem.textContent = `Выбрана тренировка: ${item.title}`
}

async function selectItem(id: string): Promise<void> {
    if (state.busy || !state.loaded) return

    setBusy(true)
    showCatalogStatus('Загружаем подробности тренировки…')

    try {
        const item = await getItem(id)

        state.items = state.items.map(current =>
            current.id === item.id ? item : current,
        )

        state.selectedItemId = item.id

        const cards = catalogList.querySelectorAll<ItemCard>('item-card')

        for (const card of cards) {
            const isSelected = card.dataset.itemId === item.id

            card.selected = isSelected

            if (isSelected) {
                card.item = item
            }
        }

        renderDetails()

        showCatalogStatus('Тренировка выбрана.')
    } catch (error) {
        showCatalogStatus(
            `Не удалось загрузить тренировку. ${reason(error)}`,
            true,
        )
    } finally {
        setBusy(false)
    }
}

function getBookingStatusLabel(status: BookingStatus): string {
    return status === 'active' ? 'Действует' : 'Отменена'
}

function renderBookings(): void {
    bookingsList.replaceChildren()

    for (const booking of state.bookings) {
        const card = document.createElement('article')
        card.className = 'history__card'
        card.dataset.bookingId = booking.id
        card.dataset.testid = 'booking-card'

        const item = state.items.find(item => item.id === booking.itemId)

        const title = document.createElement('h3')
        title.textContent = item?.title ?? booking.itemId

        const name = document.createElement('p')
        name.textContent = `Участник: ${booking.name}`

        const quantity = document.createElement('p')
        quantity.textContent = `Количество мест: ${booking.quantity}`

        const status = document.createElement('p')
        status.className = `history__status history__status--${booking.status}`

        status.textContent = `Статус: ${getBookingStatusLabel(booking.status)}`

        card.append(title, name, quantity, status)

        if (booking.comment !== '') {
            const comment = document.createElement('p')
            comment.textContent = `Комментарий: ${booking.comment}`
            card.append(comment)
        }

        const cancelButton = document.createElement('button')

        cancelButton.type = 'button'
        cancelButton.className = 'history__cancel'
        cancelButton.dataset.testid = 'cancel-booking'
        cancelButton.dataset.cancelId = booking.id

        cancelButton.textContent = booking.status === 'cancelled' ? 'Отменена' : 'Отменить'
        cancelButton.disabled = state.busy || booking.status === 'cancelled'

        card.append(cancelButton)
        bookingsList.append(card)
    }
}

async function loadBookings(): Promise<void> {
    historyStatus.textContent = 'Загружаем заявки…'
    historyStatus.classList.remove('error')

    try {
        state.bookings = await getBookings()
        state.bookingsLoaded = true

        renderBookings()

        historyStatus.textContent = state.bookings.length === 0
            ? 'Заявок пока нет.'
            : `Всего заявок: ${state.bookings.length}`
    } catch (error) {
        const explanation = state.bookingsLoaded ? 'Показаны последние полученные данные.' : 'Попробуйте обновить данные.'

        historyStatus.textContent = `Не удалось загрузить заявки. ${reason(error)} ${explanation}`

        historyStatus.classList.add('error')
    }
}

async function loadCatalog(): Promise<void> {
    if (state.busy) return

    setBusy(true)
    showCatalogStatus('Загружаем каталог тренировок…')

    try {
        state.items = await getItems()
        state.loaded = true

        if (state.selectedItemId !== null && !state.items.some(item => item.id === state.selectedItemId)) {
            state.selectedItemId = null

            showBookingStatus(
                'Сохранённая тренировка больше недоступна. Выберите другую. Данные формы сохранены.',
                true,
            )
        }

        renderCatalog()
        renderDetails()

        showCatalogStatus(
            state.items.length === 0 ? 'Каталог тренировок пока пуст.' : 'Каталог успешно загружен.',
        )
    } catch (error) {
        const explanation = state.loaded ? 'Показаны последние полученные данные.' : 'Нажмите «Обновить данные», чтобы повторить загрузку.'

        showCatalogStatus(
            `Не удалось загрузить каталог. ${reason(error)} ${explanation}`,
            true,
        )
    } finally {
        try {
            await loadBookings()
        } finally {
            setBusy(false)
        }
    }
}

function persistFilters(): void {
    try {
        saveFilters({
            query: state.query,
            category: state.category,
        })

        filtersStatus.textContent = ''
    } catch (error) {
        filtersStatus.textContent =
            `Не удалось сохранить фильтры. ${reason(error)}`
    }
}

function restoreFilters(): void {
    try {
        const filters = loadFilters()

        if (filters === null) return

        state.query = filters.query
        state.category = filters.category

        search.value = filters.query
        category.value = filters.category
    } catch (error) {
        filtersStatus.textContent = `Не удалось восстановить фильтры. ${reason(error)}`
    }
}

function handleSearch(): void {
    state.query = search.value

    persistFilters()
    renderCatalog()
}

function handleCategory(): void {
    const value = category.value

    if (value !== 'all' && !isCategory(value)) {
        return
    }

    state.category = value

    persistFilters()
    renderCatalog()
}

function clearFilters(): void {
    state.query = ''
    state.category = 'all'

    search.value = ''
    category.value = 'all'

    try {
        removeFilters()
        filtersStatus.textContent = ''
    } catch (error) {
        filtersStatus.textContent = `Не удалось удалить сохранённые фильтры. ${reason(error)}`
    }

    renderCatalog()
}

type FormField = keyof typeof formFields

function showBookingStatus(
    text: string,
    isError = false,
): void {
    bookingStatus.textContent = text
    bookingStatus.classList.toggle('error', isError)
}

function showFieldError(
    field: FormField,
    message: string,
): void {
    formErrors[field].textContent = message
    formFields[field].setAttribute('aria-invalid', 'true')
}

function clearFieldError(field: FormField): void {
    formErrors[field].textContent = ''
    formFields[field].removeAttribute('aria-invalid')
}

function clearFormErrors(): void {
    clearFieldError('name')
    clearFieldError('email')
    clearFieldError('quantity')
    clearFieldError('comment')

    showBookingStatus('')
}

function readBookingInput(): BookingInput | null {
    clearFormErrors()

    const result = parseBookingForm(
        new FormData(form),
        state.selectedItemId,
    )

    if (!result.ok) {
        const field = result.field

        if (field === 'name' || field === 'email' || field === 'quantity' || field === 'comment') {
            showFieldError(field, result.message)
            formFields[field].focus()
        } else {
            showBookingStatus(result.message, true)
        }

        return null
    }

    return result.data
}

async function refreshAfterMutation(): Promise<void> {
    const [items, bookings] = await Promise.all([
        getItems(),
        getBookings(),
    ])

    state.items = items
    state.bookings = bookings
    state.loaded = true
    state.bookingsLoaded = true

    renderCatalog()
    renderDetails()
    renderBookings()

    historyStatus.textContent = `Всего заявок: ${bookings.length}`
    historyStatus.classList.remove('error')

    showCatalogStatus('Данные обновлены.')
}

async function submitBooking(): Promise<void> {
    if (state.busy || submitButton.disabled) return

    const input = readBookingInput()

    if (input === null) return

    setBusy(true)
    showBookingStatus('Создаём заявку…')

    try {
        const booking = await createBooking(input)

        state.bookings = [booking, ...state.bookings]

        form.reset()
        quantityInput.value = '1'
        updateCommentCount()

        renderBookings()

        historyStatus.textContent = `Всего заявок: ${state.bookings.length}`

        const warnings: string[] = []

        try {
            removeDraft()
        } catch (error) {
            warnings.push(`Не удалось удалить черновик. ${reason(error)}`)
        }

        try {
            await refreshAfterMutation()
        } catch (error) {
            warnings.push(`Не удалось обновить данные. ${reason(error)} Нажмите «Обновить данные».`)
        }

        showBookingStatus(
            ['Заявка успешно создана.', ...warnings].join(' '),
            warnings.length > 0,
        )

    } catch (error) {
        showBookingStatus(
            `Не удалось создать заявку. ${reason(error)}`,
            true,
        )
    } finally {
        setBusy(false)
    }
}

async function submitCancel(id: string): Promise<void> {
    if (state.busy) return

    const booking = state.bookings.find(booking => booking.id === id)

    if (!booking || booking.status === 'cancelled') return

    setBusy(true)

    historyStatus.textContent = 'Отменяем заявку…'
    historyStatus.classList.remove('error')

    try {
        const updated = await cancelBooking(id)

        state.bookings = state.bookings.map(booking =>
            booking.id === updated.id ? updated : booking,
        )

        renderBookings()

        try {
            await refreshAfterMutation()

            historyStatus.textContent = 'Заявка успешно отменена.'
        } catch (error) {
            historyStatus.textContent = `Заявка отменена, но не удалось обновить данные. ${reason(error)} Нажмите «Обновить данные».`
            historyStatus.classList.add('error')
        }
    } catch (error) {
        historyStatus.textContent = `Не удалось отменить заявку. ${reason(error)}`
        historyStatus.classList.add('error')
    } finally {
        setBusy(false)
    }
}

function handleSaveDraft(): void {
    if (state.busy) return

    try {
        saveDraft({
            itemId: state.selectedItemId,
            name: nameInput.value,
            email: emailInput.value,
            quantity: quantityInput.value,
            comment: commentInput.value,
        })

        showBookingStatus('Черновик сохранён.')
    } catch (error) {
        showBookingStatus(
            `Не удалось сохранить черновик. ${reason(error)}`,
            true,
        )
    }
}

function restoreDraft(): void {
    try {
        const draft = loadDraft()

        if (draft === null) return

        nameInput.value = draft.name
        emailInput.value = draft.email
        quantityInput.value = draft.quantity
        commentInput.value = draft.comment

        updateCommentCount()

        state.selectedItemId = draft.itemId

        showBookingStatus('Черновик восстановлен.')
    } catch (error) {
        showBookingStatus(
            `Не удалось восстановить черновик. ${reason(error)}`,
            true,
        )
    }
}

function handleClearForm(): void {
    if (state.busy) return

    form.reset()
    quantityInput.value = ''
    updateCommentCount()

    state.selectedItemId = null

    clearFormErrors()
    renderCatalog()
    renderDetails()
    updateFormControls()

    try {
        removeDraft()

        showBookingStatus('Форма и черновик очищены.')
    } catch (error) {
        showBookingStatus(
            `Форма очищена, но не удалось удалить черновик. ${reason(error)}`,
            true,
        )
    }
}

function updateCommentCount(): void {
    commentCount.textContent = String(commentInput.value.length)
}

export function startApp(): void {
    search.addEventListener('input', handleSearch)
    category.addEventListener('change', handleCategory)
    resetFilters.addEventListener('click', clearFilters)

    reload.addEventListener('click', () => {
        void loadCatalog()
    })

    catalogList.addEventListener('defense-select', event => {
        if (!(event instanceof CustomEvent)) return

        const detail: unknown = event.detail

        if (isRecord(detail) && typeof detail.id === 'string') {
            void selectItem(detail.id)
        }
    })

    form.addEventListener('submit', event => {
        event.preventDefault()

        void submitBooking()
    })

    bookingsList.addEventListener('click', event => {
        if (!(event.target instanceof HTMLButtonElement)) return

        const id = event.target.dataset.cancelId

        if (id) {
            void submitCancel(id)
        }
    })

    commentInput.addEventListener('input', updateCommentCount)

    saveDraftButton.addEventListener('click', handleSaveDraft)
    clearFormButton.addEventListener('click', handleClearForm)

    restoreFilters()
    restoreDraft()
    void loadCatalog()
}