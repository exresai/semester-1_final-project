import type { ItemWithRemaining } from '../models/types.ts'
import { getItems } from '../api/client.ts'
import { ItemCard } from '../components/item-card.ts'
import { filterItems } from '../domain/filters.ts'
import type { CategoryFilter } from '../domain/catalog.ts'
import { isCategory } from '../models/guards.ts'

const catalogList = find<HTMLDivElement>('#catalog-list')
const catalogCount = find<HTMLParagraphElement>('#catalog-count')
const catalogStatus = find<HTMLParagraphElement>('#catalog-status')
const reload = find<HTMLButtonElement>('#reload')
const search = find<HTMLInputElement>('#search')
const category = find<HTMLSelectElement>('#category')
const resetFilters = find<HTMLButtonElement>('#reset-filters')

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
}

const state: AppState = {
    items: [],
    selectedItemId: null,
    query: '',
    category: 'all',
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

        catalogList.append(card)
    }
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

function handleSearch(): void {
    state.query = search.value

    renderCatalog()
}

function handleCategory(): void {
    const value = category.value

    if (value !== 'all' && !isCategory(value)) {
        return
    }

    state.category = value

    renderCatalog()
}

function clearFilters(): void {
    state.query = ''
    state.category = 'all'

    search.value = ''
    category.value = 'all'

    renderCatalog()
}

export function startApp(): void {
    search.addEventListener('input', handleSearch)
    category.addEventListener('change', handleCategory)
    resetFilters.addEventListener('click', clearFilters)

    reload.addEventListener('click', () => {
        void loadCatalog()
    })

    void loadCatalog()
}