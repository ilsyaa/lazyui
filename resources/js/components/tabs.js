// LazyUI Tabs Manager (Pill, Underline & Vertical Variants, Synchronized Sliding Indicator & Keyboard Nav)
import { LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

class TabsComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.tabs';
    static EVENT_PREFIX = 'lazy-tabs-';

    constructor(element) {
        super(element);
        this.variant = element.dataset.variant || 'pill';
        this.isVertical = this.variant === 'vertical';
        this.useHash = element.hasAttribute('data-hash');
        this.persistKey = element.dataset.persist ? `lazy_tabs_${element.dataset.persist}` : null;

        this.list = element.querySelector('[data-lazy-tabs-list]');
        this.indicator = element.querySelector('[data-lazy-tabs-indicator]');
        this.activeName = null;

        this.init();
    }

    getTabs() {
        if (!this.list) return [];
        return [...this.list.querySelectorAll('[data-lazy-tab]')];
    }

    getPanels() {
        return [...this.element.querySelectorAll(':scope > [data-lazy-tabs-panel]')];
    }

    init() {
        const tabs = this.getTabs();
        if (tabs.length === 0) return;

        let initial = null;

        if (this.useHash && window.location.hash) {
            const hashName = window.location.hash.slice(1);
            if (tabs.some((t) => t.dataset.lazyTab === hashName && !t.disabled)) {
                initial = hashName;
            }
        }

        if (!initial && this.persistKey) {
            try {
                const saved = localStorage.getItem(this.persistKey);
                if (saved && tabs.some((t) => t.dataset.lazyTab === saved && !t.disabled)) {
                    initial = saved;
                }
            } catch {
                // Ignore storage failures
            }
        }

        if (!initial && this.element.dataset.default) {
            initial = this.element.dataset.default;
        }

        if (!initial) {
            const preActive = tabs.find((t) => t.getAttribute('data-active') === 'true');
            initial = preActive?.dataset.lazyTab ?? tabs.find((t) => !t.disabled)?.dataset.lazyTab ?? null;
        }

        if (initial) {
            this.select(initial, { animateIndicator: false, emitEvent: false });
        }

        if (this.list && typeof ResizeObserver !== 'undefined') {
            this.lastListWidth = this.list.clientWidth;
            this.resizeObserver = new ResizeObserver(() => {
                const nextWidth = this.list.clientWidth;
                if (nextWidth !== this.lastListWidth) {
                    this.lastListWidth = nextWidth;
                    this.moveIndicator(false);
                }
            });
            this.resizeObserver.observe(this.list);
        }
    }

    moveIndicator(shouldAnimate = true) {
        if (!this.indicator || !this.list) return;
        const activeTab = this.getTabs().find((t) => t.dataset.lazyTab === this.activeName);
        if (!activeTab) {
            this.indicator.style.opacity = '0';
            return;
        }

        const instant = !shouldAnimate || prefersReducedMotion();
        if (instant) {
            this.indicator.style.transition = 'none';
        }

        this.indicator.style.opacity = '1';

        if (this.isVertical) {
            this.indicator.style.transform = `translateY(${activeTab.offsetTop}px)`;
            this.indicator.style.height = `${activeTab.offsetHeight}px`;
        } else {
            this.indicator.style.transform = `translateX(${activeTab.offsetLeft}px)`;
            this.indicator.style.width = `${activeTab.offsetWidth}px`;
        }

        if (instant) {
            void this.indicator.offsetWidth;
            this.indicator.style.transition = '';
        }
    }

    select(name, { animateIndicator = true, emitEvent = true } = {}) {
        const tabs = this.getTabs();
        const targetTab = tabs.find((t) => t.dataset.lazyTab === name);
        if (!targetTab || targetTab.disabled || targetTab.getAttribute('aria-disabled') === 'true') return;

        const changed = this.activeName !== name;
        this.activeName = name;

        tabs.forEach((tab) => {
            const isSelected = tab.dataset.lazyTab === name;
            tab.setAttribute('aria-selected', String(isSelected));
            tab.toggleAttribute('data-active', isSelected);
            if (!tab.hasAttribute('data-lazy-tab-link')) {
                tab.setAttribute('tabindex', isSelected ? '0' : '-1');
            }
            tab.classList.toggle('text-primary', isSelected);
            tab.classList.toggle('text-secondary', !isSelected);
        });

        this.getPanels().forEach((panel) => {
            const isActive = panel.dataset.lazyTabsPanel === name;
            panel.classList.toggle('hidden', !isActive);
            if (isActive) {
                panel.querySelectorAll('[data-lazy-scroll]').forEach((el) => LazyUI.scrollbar?.refresh(el));
            }
        });

        requestAnimationFrame(() => {
            this.moveIndicator(animateIndicator);
            if (!this.isVertical && this.list && this.list.scrollWidth > this.list.clientWidth) {
                targetTab.scrollIntoView({
                    block: 'nearest',
                    inline: 'center',
                    behavior: animateIndicator && !prefersReducedMotion() ? 'smooth' : 'auto',
                });
            }
        });

        if (this.persistKey && changed) {
            try {
                localStorage.setItem(this.persistKey, name);
            } catch {
                // Ignore storage failures
            }
        }

        if (this.useHash && changed && window.location.hash !== `#${name}`) {
            history.replaceState(null, '', `#${name}`);
        }

        if (emitEvent && changed) {
            this.emit('lazy-tabs-change', { id: this.element.id, tab: name });
        }
    }

    active() {
        return this.activeName;
    }
}

function resolveTabs(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    const root = el?.closest?.('[data-lazy-tabs]') ?? (el?.hasAttribute?.('data-lazy-tabs') ? el : null);
    return root ? TabsComponent.getOrCreateInstance(root) : null;
}

export const LazyTabs = {
    get(target) {
        return resolveTabs(target);
    },
};

window.LazyTabs = LazyTabs;

function initAllTabs() {
    document.querySelectorAll('[data-lazy-tabs]').forEach((el) => {
        TabsComponent.getOrCreateInstance(el);
    });
}

LazyUI.on('click', '[data-lazy-tab]:not([data-lazy-tab-link])', (tab) => {
    const root = tab.closest('[data-lazy-tabs]');
    if (!root) return;
    TabsComponent.getOrCreateInstance(root).select(tab.dataset.lazyTab);
});

LazyUI.on('keydown', '[data-lazy-tabs-list]', (list, event) => {
    const root = list.closest('[data-lazy-tabs]');
    if (!root) return;
    const instance = TabsComponent.getOrCreateInstance(root);
    const enabledTabs = instance.getTabs().filter((t) => !t.disabled && t.getAttribute('aria-disabled') !== 'true');
    if (enabledTabs.length === 0) return;

    const currentIndex = enabledTabs.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    const prevKey = instance.isVertical ? 'ArrowUp' : 'ArrowLeft';
    const nextKey = instance.isVertical ? 'ArrowDown' : 'ArrowRight';

    let nextIndex = null;
    if (event.key === nextKey) {
        nextIndex = (currentIndex + 1) % enabledTabs.length;
    } else if (event.key === prevKey) {
        nextIndex = (currentIndex - 1 + enabledTabs.length) % enabledTabs.length;
    } else if (event.key === 'Home') {
        nextIndex = 0;
    } else if (event.key === 'End') {
        nextIndex = enabledTabs.length - 1;
    }

    if (nextIndex !== null) {
        event.preventDefault();
        const nextTab = enabledTabs[nextIndex];
        nextTab.focus();
        if (!nextTab.hasAttribute('data-lazy-tab-link')) {
            instance.select(nextTab.dataset.lazyTab);
        }
    }
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllTabs);
} else {
    initAllTabs();
}

document.addEventListener('livewire:navigated', initAllTabs);
