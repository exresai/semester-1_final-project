import type { ItemWithRemaining } from '../models/types.ts'
import { CATEGORY_LABELS, FEATURE_LABEL } from '../domain/catalog.ts'

export class ItemCard extends HTMLElement {
    private heading = document.createElement('h3')
    private category = document.createElement('p')
    private feature = document.createElement('p')
    private availability = document.createElement('p')
    private button = document.createElement('button')

    private itemId = ''

    constructor() {
        super()

        const root = this.attachShadow({ mode: 'open' })
        const style = document.createElement('style')

        style.textContent = `
      :host {
        display: block;
        box-sizing: border-box;
        padding: 20px;
        background: white;
        border: 1px solid #cad4db;
        border-radius: 8px;
        overflow-wrap: anywhere;
      }

      :host([selected]) {
        border-color: #185b76;
        box-shadow: inset 0 0 0 1px #185b76;
      }

      h3 {
        margin: 0 0 10px;
        font-size: 20px;
      }

      p {
        margin: 0 0 10px;
      }

      button {
        font: inherit;
        border: 1px solid #185b76;
        color: #185b76;
        background: white;
        border-radius: 6px;
        padding: 8px 12px;
        cursor: pointer;
      }

      button:focus-visible {
        outline: 3px solid #d39220;
        outline-offset: 3px;
      }
    `

        this.button.type = 'button'
        this.button.textContent = 'Выбрать'
        this.button.setAttribute('aria-pressed', 'false')

        root.append(
            style,
            this.heading,
            this.category,
            this.feature,
            this.availability,
            this.button,
        )
    }

    set item(value: ItemWithRemaining) {
        this.itemId = value.id

        this.heading.textContent = value.title
        this.category.textContent = CATEGORY_LABELS[value.category]
        this.feature.textContent = `${FEATURE_LABEL}: ${value.feature}`

        this.availability.textContent =
            `Свободно мест: ${value.remaining} из ${value.capacity}`

        this.button.setAttribute(
            'aria-label',
            `Выбрать тренировку: ${value.title}`,
        )
    }

    set selected(value: boolean) {
        this.toggleAttribute('selected', value)

        this.button.textContent = value ? 'Выбрано' : 'Выбрать'
        this.button.setAttribute('aria-pressed', String(value))
    }

    private handleSelect = () => {
        if (!this.itemId) return

        this.button.dispatchEvent(
            new CustomEvent('defense-select', {
                detail: { id: this.itemId },
                bubbles: true,
                composed: true,
            }),
        )
    }

    connectedCallback() {
        this.button.addEventListener('click', this.handleSelect)
    }

    disconnectedCallback() {
        this.button.removeEventListener('click', this.handleSelect)
    }
}

customElements.define('item-card', ItemCard)