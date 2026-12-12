// LazyUI Navigation Sliding Hover Indicator (All Presets, 2D Vertical/Horizontal, Scroll/Collapse/Navigate Safe)
import { LazyUI } from '../core/index.js';

const ITEM_SELECTOR = '[data-lazy-nav-item]:not([aria-disabled="true"]), summary[data-lazy-nav-summary]';
const navStates = new WeakMap();
const activeNavs = new Set();

function getState(nav) {
    let state = navStates.get(nav);
    if (!state) {
        state = { visible: false, activeItem: null, bound: false, ro: null };
        navStates.set(nav, state);
    }
    return state;
}

function ensureIndicator(nav) {
    let indicator = nav.querySelector(':scope > [data-lazy-nav-indicator]');
    if (!indicator) {
        indicator = document.createElement('span');
        indicator.setAttribute('data-lazy-nav-indicator', '');
        indicator.setAttribute('aria-hidden', 'true');
        indicator.className = 'lazy-nav-indicator pointer-events-none absolute top-0 left-0 z-0 m-0 rounded-lg bg-elevated/60 opacity-0';
        nav.prepend(indicator);
    }
    return indicator;
}

function positionIndicator(nav, item, instant = false) {
    if (!nav.isConnected || !item.isConnected) return false;
    const navRect = nav.getBoundingClientRect();
    const itemRect = item.getBoundingClientRect();
    if (navRect.width === 0 || navRect.height === 0 || itemRect.width === 0 || itemRect.height === 0) {
        return false;
    }

    const indicator = ensureIndicator(nav);
    const x = itemRect.left - navRect.left + nav.scrollLeft;
    const y = itemRect.top - navRect.top + nav.scrollTop;

    if (instant) {
        indicator.dataset.instant = 'true';
    }

    indicator.style.width = `${itemRect.width}px`;
    indicator.style.height = `${itemRect.height}px`;
    indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    if (instant) {
        void indicator.offsetWidth;
        delete indicator.dataset.instant;
    }

    indicator.style.opacity = '1';
    return true;
}

function hideNav(nav) {
    const state = navStates.get(nav);
    if (!state) return;

    const indicator = nav.querySelector(':scope > [data-lazy-nav-indicator]');
    if (indicator) {
        indicator.style.opacity = '0';
    }

    state.visible = false;
    state.activeItem = null;
    activeNavs.delete(nav);
}

function hideAllNavs() {
    [...activeNavs].forEach((nav) => hideNav(nav));
}

function isItemHiddenByCollapsedGroup(item) {
    let details = item.parentElement?.closest('details');
    while (details) {
        if (!details.open && !(item.matches('summary') && item.parentElement === details)) {
            return true;
        }
        details = details.parentElement?.closest('details');
    }
    return false;
}

function resyncNav(nav) {
    const state = navStates.get(nav);
    if (!state || !state.visible || !state.activeItem) return;
    if (!nav.isConnected || !state.activeItem.isConnected || isItemHiddenByCollapsedGroup(state.activeItem)) {
        hideNav(nav);
        return;
    }
    if (!positionIndicator(nav, state.activeItem, true)) {
        hideNav(nav);
    }
}

function bindNav(nav) {
    if (!(nav instanceof HTMLElement)) return;
    const state = getState(nav);
    if (state.bound) return;

    state.bound = true;
    nav.setAttribute('data-lazy-nav', 'ready');
    ensureIndicator(nav);

    nav.addEventListener('pointerleave', () => hideNav(nav));

    if (typeof ResizeObserver !== 'undefined') {
        state.ro = new ResizeObserver(() => {
            if (state.visible) {
                resyncNav(nav);
            }
        });
        state.ro.observe(nav);
    }
}

function initAllNavs() {
    document.querySelectorAll('[data-lazy-nav]').forEach(bindNav);
}

// Mouse-only sliding hover delegation
document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    // Hide indicator when entering dropdown panels, section labels, or disabled nav items
    if (target.closest('[data-lazy-dropdown-panel], [data-lazy-nav-section-label], [data-lazy-nav-item][aria-disabled="true"]')) {
        const outerNav = target.closest('[data-lazy-nav]');
        if (outerNav) hideNav(outerNav);
        return;
    }

    const item = target.closest(ITEM_SELECTOR);
    if (!item) {
        const nav = target.closest('[data-lazy-nav]');
        if (nav && (target === nav || !target.closest('[data-lazy-nav-subitems], .space-y-0\\.5'))) {
            hideNav(nav);
        }
        return;
    }

    const nav = item.closest('[data-lazy-nav]');
    if (!nav) return;

    bindNav(nav);
    const state = getState(nav);
    if (state.visible && state.activeItem === item) return;

    const wasVisible = state.visible;
    if (positionIndicator(nav, item, !wasVisible)) {
        state.visible = true;
        state.activeItem = item;
        activeNavs.add(nav);
    }
});

// Resync or hide when collapsible <details> toggles inside an active nav
document.addEventListener(
    'toggle',
    (event) => {
        const target = event.target instanceof Element ? event.target : null;
        const nav = target?.closest('[data-lazy-nav]');
        if (!nav) return;

        const state = navStates.get(nav);
        if (target instanceof HTMLDetailsElement && !target.open && state?.activeItem && isItemHiddenByCollapsedGroup(state.activeItem)) {
            hideNav(nav);
            return;
        }

        requestAnimationFrame(() => resyncNav(nav));
    },
    true,
);

// Resync if scrolling occurs while hovering inside a scrollable nav
document.addEventListener(
    'scroll',
    (event) => {
        if (activeNavs.size === 0) return;
        const scroller = event.target;
        activeNavs.forEach((nav) => {
            if (scroller === nav || (scroller instanceof Node && scroller.contains(nav))) {
                resyncNav(nav);
            }
        });
    },
    { capture: true, passive: true },
);

window.addEventListener('blur', hideAllNavs);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllNavs);
} else {
    initAllNavs();
}

document.addEventListener('livewire:navigated', () => {
    hideAllNavs();
    initAllNavs();
});

LazyUI.onNavigate(hideAllNavs);
