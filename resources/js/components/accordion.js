// LazyUI Accordion Manager (Single/Multiple Mode, Keyboard Nav & 60fps CSS Grid Expand)
import { LazyBaseComponent, LazyUI } from '../core/index.js';

class AccordionComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.accordion';
    static EVENT_PREFIX = 'lazy-accordion-';

    constructor(element) {
        super(element);
        this.multiple = element.hasAttribute('data-multiple');
    }

    getItems() {
        return [...this.element.querySelectorAll(':scope > [data-lazy-accordion-item]')];
    }

    getTriggers() {
        return this.getItems()
            .map((item) => item.querySelector(':scope > [data-lazy-accordion-trigger]'))
            .filter((btn) => btn && !btn.disabled && btn.getAttribute('aria-disabled') !== 'true');
    }

    openItem(item) {
        if (!item || item.hasAttribute('data-disabled')) return;
        const trigger = item.querySelector(':scope > [data-lazy-accordion-trigger]');
        const panel = item.querySelector(':scope > [data-lazy-accordion-panel]');
        if (!trigger || !panel || item.getAttribute('data-open') === 'true') return;

        if (!this.multiple) {
            this.getItems().forEach((other) => {
                if (other !== item && other.getAttribute('data-open') === 'true') {
                    this.closeItem(other);
                }
            });
        }

        item.setAttribute('data-open', 'true');
        trigger.setAttribute('aria-expanded', 'true');
        panel.removeAttribute('inert');
        this.emit('lazy-accordion-opened', { id: item.id });
    }

    closeItem(item) {
        if (!item) return;
        const trigger = item.querySelector(':scope > [data-lazy-accordion-trigger]');
        const panel = item.querySelector(':scope > [data-lazy-accordion-panel]');
        if (!trigger || !panel || item.getAttribute('data-open') !== 'true') return;

        item.removeAttribute('data-open');
        trigger.setAttribute('aria-expanded', 'false');
        panel.setAttribute('inert', '');
        this.emit('lazy-accordion-closed', { id: item.id });
    }

    toggleItem(item) {
        if (item.getAttribute('data-open') === 'true') {
            this.closeItem(item);
        } else {
            this.openItem(item);
        }
    }

    _resolveItem(target) {
        if (!target) return null;
        if (typeof target === 'string') {
            const el = document.getElementById(target);
            return el && this.element.contains(el) ? el : null;
        }
        return target instanceof Element && this.element.contains(target) ? target : null;
    }

    open(target) {
        const item = this._resolveItem(target);
        if (item) this.openItem(item);
    }

    close(target) {
        const item = this._resolveItem(target);
        if (item) this.closeItem(item);
    }

    toggle(target) {
        const item = this._resolveItem(target);
        if (item) this.toggleItem(item);
    }

    openAll() {
        if (!this.multiple) return;
        this.getItems().forEach((item) => this.openItem(item));
    }

    closeAll() {
        this.getItems().forEach((item) => this.closeItem(item));
    }
}

function resolveAccordion(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    const root = el?.closest?.('[data-lazy-accordion]') ?? (el?.hasAttribute?.('data-lazy-accordion') ? el : null);
    return root ? AccordionComponent.getOrCreateInstance(root) : null;
}

export const LazyAccordion = {
    get(target) {
        return resolveAccordion(target);
    },
};

window.LazyAccordion = LazyAccordion;

LazyUI.on('click', '[data-lazy-accordion-trigger]', (trigger) => {
    const item = trigger.closest('[data-lazy-accordion-item]');
    const root = item?.closest('[data-lazy-accordion]');
    if (!root || !item || item.hasAttribute('data-disabled')) return;
    AccordionComponent.getOrCreateInstance(root).toggleItem(item);
});

LazyUI.on('keydown', '[data-lazy-accordion-trigger]', (trigger, event) => {
    const root = trigger.closest('[data-lazy-accordion]');
    if (!root) return;
    const instance = AccordionComponent.getOrCreateInstance(root);
    const triggers = instance.getTriggers();
    const index = triggers.indexOf(trigger);
    if (index === -1) return;

    let nextIndex = null;
    if (event.key === 'ArrowDown') {
        nextIndex = (index + 1) % triggers.length;
    } else if (event.key === 'ArrowUp') {
        nextIndex = (index - 1 + triggers.length) % triggers.length;
    } else if (event.key === 'Home') {
        nextIndex = 0;
    } else if (event.key === 'End') {
        nextIndex = triggers.length - 1;
    }

    if (nextIndex !== null) {
        event.preventDefault();
        triggers[nextIndex]?.focus();
    }
});
