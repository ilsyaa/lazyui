// LazyUI Navigation Sliding Hover Indicator & Pinnable Items (All Presets, 2D Vertical/Horizontal, Scroll/Collapse/Navigate Safe)
import { animate, LazyUI, prefersReducedMotion } from '../core/index.js';

const ITEM_SELECTOR = '[data-lazy-nav-item]:not([aria-disabled="true"]), summary[data-lazy-nav-summary]';
const FALLBACK_PIN_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5" /><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" /></svg>';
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

function getPinStorageKey(nav) {
    return nav?.dataset?.pinStorageKey || 'lazy_nav_pins:navigation';
}

function getMaxPins(nav) {
    return Math.max(1, Number.parseInt(nav?.dataset?.maxPins || '6', 10) || 6);
}

function readPins(storageKey) {
    try {
        const parsed = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (!Array.isArray(parsed)) return [];
        return [...new Set(parsed.map((v) => String(v || '').trim()).filter(Boolean))];
    } catch {
        return [];
    }
}

function writePins(storageKey, pins) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(pins));
    } catch {
        // Ignore storage quota or private-mode errors
    }
}

function getSourcePinMap(nav) {
    const map = new Map();
    if (!nav) return map;

    nav.querySelectorAll('[data-lazy-nav-item][data-pin-id]').forEach((item) => {
        if (item.closest('[data-lazy-nav-pinned]')) return;
        const pinId = item.getAttribute('data-pin-id')?.trim();
        if (pinId && !map.has(pinId)) {
            map.set(pinId, item);
        }
    });

    return map;
}

function resolveInheritedIcon(sourceItem) {
    const existing = sourceItem.querySelector('[data-lazy-nav-icon]');
    if (existing) return null;

    // Preserve dot-only items without adding an extra icon
    if (sourceItem.querySelector(':scope > span > span[aria-hidden="true"] > span.rounded-full')) {
        return null;
    }

    const parentGroupIcon = sourceItem
        .closest('details[data-lazy-nav-group]')
        ?.querySelector(':scope > summary [data-lazy-nav-icon]');

    const iconWrap = document.createElement('span');
    iconWrap.setAttribute('data-lazy-nav-icon', '');
    const isActive = sourceItem.getAttribute('aria-current') === 'page';
    iconWrap.className = `inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-full ${isActive ? 'text-primary' : 'text-secondary'}`;

    if (parentGroupIcon) {
        iconWrap.innerHTML = parentGroupIcon.innerHTML;
    } else {
        iconWrap.innerHTML = FALLBACK_PIN_ICON;
    }

    return iconWrap;
}

function syncPinButtonState(btn, labelText, isPinned) {
    if (!btn) return;
    const actionLabel = `${isPinned ? 'Unpin' : 'Pin'} ${labelText}`.trim();
    btn.setAttribute('aria-pressed', isPinned ? 'true' : 'false');
    btn.setAttribute('aria-label', actionLabel);
    btn.setAttribute('title', actionLabel);
}

function createPinnedClone(sourceItem, pinId) {
    const sourceWrap = sourceItem.closest('[data-lazy-nav-pin-wrap]');
    if (!sourceWrap) return null;

    const cloneWrap = sourceWrap.cloneNode(true);
    cloneWrap.setAttribute('data-lazy-nav-pinned-item', 'true');

    const cloneItem = cloneWrap.querySelector('[data-lazy-nav-item]');
    const clonePinBtn = cloneWrap.querySelector('[data-lazy-nav-pin]');
    const labelText = cloneItem?.querySelector('[data-lazy-nav-label]')?.textContent?.trim() || cloneItem?.getAttribute('title') || pinId;

    if (cloneItem) {
        cloneItem.removeAttribute('id');
        const inheritedIcon = resolveInheritedIcon(sourceItem);
        if (inheritedIcon) {
            const labelRow = cloneItem.querySelector(':scope > span');
            labelRow?.prepend(inheritedIcon);
        }
    }

    syncPinButtonState(clonePinBtn, labelText, true);
    return cloneWrap;
}

function renderPinnedNav(nav, animatePinId = null) {
    if (!(nav instanceof HTMLElement) || !nav.hasAttribute('data-lazy-nav-pinnable')) return;

    const pinnedSection = nav.querySelector(':scope > [data-lazy-nav-pinned]');
    const pinnedList = pinnedSection?.querySelector('[data-lazy-nav-pinned-list]');
    if (!pinnedSection || !pinnedList) return;

    const storageKey = getPinStorageKey(nav);
    const maxPins = getMaxPins(nav);
    const savedPins = readPins(storageKey).slice(0, maxPins);
    const sourceMap = getSourcePinMap(nav);
    const pinnedSet = new Set(savedPins);

    // Sync pin button states on all source items
    sourceMap.forEach((sourceItem, pinId) => {
        const wrap = sourceItem.closest('[data-lazy-nav-pin-wrap]');
        const pinBtn = wrap?.querySelector('[data-lazy-nav-pin]');
        const labelText = sourceItem.querySelector('[data-lazy-nav-label]')?.textContent?.trim() || sourceItem.getAttribute('title') || pinId;
        syncPinButtonState(pinBtn, labelText, pinnedSet.has(pinId));
    });

    // Render only pinned items that still exist in DOM (permission-safe)
    const fragment = document.createDocumentFragment();
    let renderedCount = 0;
    let animatedNode = null;

    savedPins.forEach((pinId) => {
        const sourceItem = sourceMap.get(pinId);
        if (!sourceItem) return;
        const clone = createPinnedClone(sourceItem, pinId);
        if (!clone) return;
        fragment.appendChild(clone);
        renderedCount += 1;
        if (animatePinId && pinId === animatePinId) {
            animatedNode = clone;
        }
    });

    pinnedList.innerHTML = '';
    pinnedList.appendChild(fragment);
    pinnedSection.hidden = renderedCount === 0;

    if (animatedNode && !prefersReducedMotion()) {
        animate(
            animatedNode,
            { opacity: [0, 1], y: [-6, 0] },
            { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
        );
    }

    if (navStates.get(nav)?.visible) {
        requestAnimationFrame(() => resyncNav(nav));
    }
}

function updateNavPins(nav, action, pinId = null, triggerBtn = null) {
    if (!(nav instanceof HTMLElement) || !nav.hasAttribute('data-lazy-nav-pinnable')) return false;

    const storageKey = getPinStorageKey(nav);
    const maxPins = getMaxPins(nav);
    const current = readPins(storageKey);
    let next = [...current];
    let resolvedAction = action;
    let animatePinId = null;

    if (action === 'clear') {
        next = [];
    } else if (action === 'pin') {
        if (!pinId || current.includes(pinId)) return false;
        if (current.length >= maxPins) {
            if (triggerBtn && !prefersReducedMotion()) {
                animate(triggerBtn, { x: [0, -3, 3, -2, 2, 0] }, { duration: 0.28, ease: [0.22, 1, 0.36, 1] });
            }
            nav.dispatchEvent(
                new CustomEvent('lazy-nav-pin-limit', {
                    bubbles: true,
                    detail: { max: maxPins, pins: current, pinId, storageKey },
                }),
            );
            return false;
        }
        next.push(pinId);
        animatePinId = pinId;
    } else if (action === 'unpin') {
        if (!pinId || !current.includes(pinId)) return false;
        next = current.filter((id) => id !== pinId);
    } else if (action === 'toggle') {
        if (!pinId) return false;
        if (current.includes(pinId)) {
            resolvedAction = 'unpin';
            next = current.filter((id) => id !== pinId);
        } else {
            return updateNavPins(nav, 'pin', pinId, triggerBtn);
        }
    }

    writePins(storageKey, next);
    renderPinnedNav(nav, animatePinId);

    nav.dispatchEvent(
        new CustomEvent('lazy-nav-pin-change', {
            bubbles: true,
            detail: { pins: next, action: resolvedAction, pinId, storageKey },
        }),
    );

    return true;
}

function resolvePinnableNav(navOrKey = null) {
    if (navOrKey instanceof HTMLElement) {
        return navOrKey.hasAttribute('data-lazy-nav-pinnable')
            ? navOrKey
            : navOrKey.closest('[data-lazy-nav-pinnable]');
    }
    if (typeof navOrKey === 'string' && navOrKey.trim() !== '') {
        const byId = document.getElementById(navOrKey);
        if (byId?.hasAttribute('data-lazy-nav-pinnable')) return byId;
        const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(navOrKey) : navOrKey;
        return document.querySelector(`[data-lazy-nav-pinnable][data-pin-storage-key="${escaped}"]`);
    }
    return document.querySelector('[data-lazy-nav-pinnable]');
}

export const LazyNav = {
    getPins(navOrKey = null) {
        const nav = resolvePinnableNav(navOrKey);
        if (nav) return readPins(getPinStorageKey(nav));
        if (typeof navOrKey === 'string' && navOrKey.trim() !== '') {
            return readPins(navOrKey);
        }
        return [];
    },
    pin(navOrKey, pinId) {
        const nav = resolvePinnableNav(navOrKey);
        return nav ? updateNavPins(nav, 'pin', pinId) : false;
    },
    unpin(navOrKey, pinId) {
        const nav = resolvePinnableNav(navOrKey);
        return nav ? updateNavPins(nav, 'unpin', pinId) : false;
    },
    togglePin(navOrKey, pinId) {
        const nav = resolvePinnableNav(navOrKey);
        return nav ? updateNavPins(nav, 'toggle', pinId) : false;
    },
    clearPins(navOrKey = null) {
        const nav = resolvePinnableNav(navOrKey);
        return nav ? updateNavPins(nav, 'clear') : false;
    },
    refresh(navOrKey = null) {
        if (navOrKey) {
            const nav = resolvePinnableNav(navOrKey);
            if (nav) renderPinnedNav(nav);
            return;
        }
        document.querySelectorAll('[data-lazy-nav-pinnable]').forEach((nav) => renderPinnedNav(nav));
    },
};

window.LazyNav = LazyNav;

function initAllNavs() {
    document.querySelectorAll('[data-lazy-nav]').forEach(bindNav);
    document.querySelectorAll('[data-lazy-nav-pinnable]').forEach((nav) => renderPinnedNav(nav));
}

// Delegated pin/unpin click handler
LazyUI.on('click', '[data-lazy-nav-pin]', (btn, event) => {
    event.preventDefault();
    event.stopPropagation();

    const nav = btn.closest('[data-lazy-nav-pinnable]');
    const pinId = btn.getAttribute('data-lazy-nav-pin')?.trim();
    if (!nav || !pinId) return;

    updateNavPins(nav, 'toggle', pinId, btn);
});

// Forward clicks on cloned button nav items inside [data-lazy-nav-pinned] to the original source button
LazyUI.on('click', '[data-lazy-nav-pinned-item] button[data-lazy-nav-item][data-pin-id]', (btn, event) => {
    const nav = btn.closest('[data-lazy-nav-pinnable]');
    const pinId = btn.getAttribute('data-pin-id')?.trim();
    if (!nav || !pinId) return;

    const sourceItem = getSourcePinMap(nav).get(pinId);
    if (sourceItem && sourceItem !== btn) {
        event.preventDefault();
        sourceItem.click();
    }
});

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

    const pinBtn = target.closest('[data-lazy-nav-pin]');
    const item = pinBtn
        ? pinBtn.closest('[data-lazy-nav-pin-wrap]')?.querySelector(ITEM_SELECTOR)
        : target.closest(ITEM_SELECTOR);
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

window.addEventListener('storage', (event) => {
    if (!event.key) return;
    document.querySelectorAll('[data-lazy-nav-pinnable]').forEach((nav) => {
        if (getPinStorageKey(nav) === event.key) {
            renderPinnedNav(nav);
        }
    });
});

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
