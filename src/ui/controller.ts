import type { ItemWithRemaining } from '../models/types.ts'
import { getItems } from '../api/client.ts'
import { ItemCard } from '../components/item-card.ts'

const catalogList = find<HTMLDivElement>('#catalog-list')
const catalogCount = find<HTMLParagraphElement>('#catalog-count')
const catalogStatus = find<HTMLParagraphElement>('#catalog-status')
const reload = find<HTMLButtonElement>('#reload')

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
    busy: boolean
    loaded: boolean
}

const state: AppState = {
    items: [],
    selectedItemId: null,
    busy: false,
    loaded: false,
}

function reason(error: unknown): string {
    return error instanceof Error ? error.message : 'Неизвестная ошибка.'
}

function showCatalogStatus(text: string, isError = false): void {
    catalogStatus.textContent = text
    catalogStatus.classList.toggle('error', isError)
}

function setBusy(value: boolean): void {
    state.busy = value
    reload.disabled = value
}

function renderCatalog(): void {
    catalogList.replaceChildren()

    for (const item of state.items) {
        const card = new ItemCard()

        card.item = item
        card.selected = item.id === state.selectedItemId
        card.dataset.testid = 'item-card'

        catalogList.append(card)
    }

    catalogCount.textContent = `Найдено: ${state.items.length}`
}

async function loadCatalog(): Promise<void> {
    if (state.busy) return

    setBusy(true)
    showCatalogStatus('Загружаем каталог тренировок…')

    try {
        state.items = await getItems()
        state.loaded = true

        renderCatalog()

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
        setBusy(false)
    }
}

export function startApp(): void {
    reload.addEventListener('click', () => {
        void loadCatalog()
    })

    void loadCatalog()
}