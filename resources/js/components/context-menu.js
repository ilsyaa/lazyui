// LazyUI Context Menu Component — Pointer-positioned, viewport-clamped, touch long-press, keyboard & submenu support
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeMenus = new Set();
let openInstance = null;
let longPressTimer = null;
let longPressOrigin = null;
let lastTouchOpenAt = 0;

const SPRING_MENU = { type: 'spring', stiffness: 450, damping: 17, mass: 0.58 };
const VIEWPORT_PADDING = 8;

function parsePayload(raw) {
    if (raw === undefined || raw === null || raw === '') return null;
    try {
        return JSON.parse(raw);
    } catch {
        return raw;
    }
}

function getFocusableItems(container) {
    if (!container) return [];
    return Array.from(
        container.querySelectorAll('[data-lazy-context-menu-item], [data-lazy-context-menu-subtrigger]'),
    ).filter((el) => {
        if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
        const parentSubpanel = el.closest('[data-lazy-context-menu-subpanel]');
        if (parentSubpanel && !container.contains(parentSubpanel)) return false;
        if (parentSubpanel && parentSubpanel !== container && parentSubpanel.classList.contains('hidden')) return false;
        return true;
    });
}

class ContextMenuComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.contextMenu';
    static EVENT_PREFIX = 'lazy-context-menu-';

    constructor(element) {
        super(element);
        this.panel = element.querySelector('[data-lazy-context-menu-panel]');
        this.trigger = element.querySelector('[data-lazy-context-menu-trigger]');
        this.panelAnim = null;
        this.subAnim = null;
        this.openSubmenu = null;
        this.subHoverTimer = null;
        this.contextTarget = null;
        this.contextPayload = null;
        this.isOpen = false;

        this.handlePanelClick = this.handlePanelClick.bind(this);
        this.handlePointerOver = this.handlePointerOver.bind(this);

        if (this.panel) {
            this.panel.addEventListener('click', this.handlePanelClick);
            this.panel.addEventListener('mouseover', this.handlePointerOver);
        }

        activeMenus.add(this);
    }

    get disabled() {
        return this.element.dataset.disabled === 'true';
    }

    open(x, y, targetEl = null, payload = undefined) {
        if (this.disabled || !this.panel) return;

        if (openInstance && openInstance !== this) {
            openInstance.close(true);
        }

        this.contextTarget = targetEl || this.trigger || this.element;
        this.contextPayload = payload !== undefined ? payload : parsePayload(targetEl?.dataset?.contextPayload);
        this.closeSubmenu(true);

        this.panelAnim?.stop?.();
        this.panel.classList.remove('hidden');
        this.panel.style.visibility = 'hidden';
        LazyUI.floating?.promote(this.panel, {
            onClose: (imm) => this.close(imm),
        });
        this.panel.style.transform = 'none';
        this.panel.style.left = '0px';
        this.panel.style.top = '0px';

        const rect = this.panel.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        const openLeft = x + rect.width > vw - VIEWPORT_PADDING;
        const openUp = y + rect.height > vh - VIEWPORT_PADDING;

        let left = openLeft ? x - rect.width : x;
        let top = openUp ? y - rect.height : y;

        left = Math.max(VIEWPORT_PADDING, Math.min(left, vw - rect.width - VIEWPORT_PADDING));
        top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - rect.height - VIEWPORT_PADDING));

        this.panel.style.left = `${left - rect.left}px`;
        this.panel.style.top = `${top - rect.top}px`;
        this.panel.style.transform = '';
        this.panel.style.transformOrigin = `${openLeft ? 'right' : 'left'} ${openUp ? 'bottom' : 'top'}`;
        this.panel.style.visibility = '';
        this.isOpen = true;
        openInstance = this;

        if (prefersReducedMotion()) {
            this.panel.style.opacity = '1';
            this.panel.style.transform = '';
        } else {
            this.panelAnim = animate(
                this.panel,
                { opacity: [0, 1], scale: [0.94, 1] },
                SPRING_MENU,
            );
            this.panelAnim.finished?.then?.(() => {
                if (this.panel.isConnected) this.panel.style.transform = '';
            }).catch?.(() => {});
        }

        this.emit('lazy-context-menu-open', {
            id: this.element.id || null,
            target: this.contextTarget,
            payload: this.contextPayload,
        });
    }

    close(immediate = false) {
        if (!this.isOpen || !this.panel) return;

        this.isOpen = false;
        this.closeSubmenu(true);
        LazyUI.floating?.markClosing(this.panel);
        if (openInstance === this) {
            openInstance = null;
        }

        this.panelAnim?.stop?.();

        if (immediate || prefersReducedMotion()) {
            LazyUI.floating?.demote(this.panel);
            this.panel.classList.add('hidden');
            this.panel.style.opacity = '';
            this.panel.style.transform = '';
        } else {
            this.panelAnim = animate(
                this.panel,
                { opacity: 0, scale: 0.96 },
                { duration: 0.12, ease: [0.22, 1, 0.36, 1] },
            );
            const done = () => {
                if (!this.isOpen && this.panel.isConnected) {
                    LazyUI.floating?.demote(this.panel);
                    this.panel.classList.add('hidden');
                    this.panel.style.opacity = '';
                    this.panel.style.transform = '';
                }
            };
            (this.panelAnim.finished ?? this.panelAnim).then?.(done).catch?.(() => {});
        }

        this.emit('lazy-context-menu-close', {
            id: this.element.id || null,
        });
    }

    handlePanelClick(event) {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const subTrigger = target.closest('[data-lazy-context-menu-subtrigger]');
        if (subTrigger) {
            const submenu = subTrigger.closest('[data-lazy-context-menu-submenu]');
            if (submenu) {
                if (this.openSubmenu === submenu) {
                    this.closeSubmenu();
                } else {
                    this.showSubmenu(submenu);
                }
            }
            return;
        }

        const item = target.closest('[data-lazy-context-menu-item]');
        if (!item || item.disabled || item.getAttribute('aria-disabled') === 'true') return;

        this.emit('lazy-context-menu-select', {
            id: this.element.id || null,
            item,
            label: item.textContent?.trim() || '',
            target: this.contextTarget,
            payload: this.contextPayload,
        });

        if (!item.hasAttribute('data-keep-open')) {
            this.close();
        }
    }

    handlePointerOver(event) {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const submenu = target.closest('[data-lazy-context-menu-submenu]');
        clearTimeout(this.subHoverTimer);

        if (submenu) {
            this.subHoverTimer = setTimeout(() => {
                this.showSubmenu(submenu);
            }, 60);
            return;
        }

        if (target.closest('[data-lazy-context-menu-item]') && !target.closest('[data-lazy-context-menu-subpanel]')) {
            this.subHoverTimer = setTimeout(() => {
                this.closeSubmenu();
            }, 90);
        }
    }

    showSubmenu(submenu) {
        if (!submenu || this.openSubmenu === submenu) return;
        this.closeSubmenu(true);

        const trigger = submenu.querySelector('[data-lazy-context-menu-subtrigger]');
        const subpanel = submenu.querySelector('[data-lazy-context-menu-subpanel]');
        if (!trigger || !subpanel) return;

        this.openSubmenu = submenu;
        trigger.setAttribute('aria-expanded', 'true');

        subpanel.classList.remove('hidden');
        subpanel.style.visibility = 'hidden';
        LazyUI.floating?.promote(subpanel, {
            onClose: () => this.closeSubmenu(true),
        });
        subpanel.style.transform = 'none';
        subpanel.style.left = '0px';
        subpanel.style.top = '0px';

        const trigRect = trigger.getBoundingClientRect();
        const subRect = subpanel.getBoundingClientRect();
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        const flipLeft = trigRect.right + subRect.width + 4 > vw - VIEWPORT_PADDING;
        let left = flipLeft ? trigRect.left - subRect.width - 4 : trigRect.right + 4;
        let top = trigRect.top - 4;

        left = Math.max(VIEWPORT_PADDING, Math.min(left, vw - subRect.width - VIEWPORT_PADDING));
        top = Math.max(VIEWPORT_PADDING, Math.min(top, vh - subRect.height - VIEWPORT_PADDING));

        subpanel.style.left = `${left - subRect.left}px`;
        subpanel.style.top = `${top - subRect.top}px`;
        subpanel.style.transform = '';
        subpanel.style.transformOrigin = `${flipLeft ? 'right' : 'left'} top`;
        subpanel.style.visibility = '';

        if (!prefersReducedMotion()) {
            this.subAnim?.stop?.();
            this.subAnim = animate(subpanel, { opacity: [0, 1], scale: [0.95, 1] }, SPRING_MENU);
        }
    }

    closeSubmenu(immediate = false) {
        clearTimeout(this.subHoverTimer);
        if (!this.openSubmenu) return;

        const submenu = this.openSubmenu;
        this.openSubmenu = null;
        const trigger = submenu.querySelector('[data-lazy-context-menu-subtrigger]');
        const subpanel = submenu.querySelector('[data-lazy-context-menu-subpanel]');

        trigger?.setAttribute('aria-expanded', 'false');
        this.subAnim?.stop?.();

        if (subpanel) {
            LazyUI.floating?.demote(subpanel);
            if (immediate || prefersReducedMotion()) {
                subpanel.classList.add('hidden');
                subpanel.style.opacity = '';
                subpanel.style.transform = '';
            } else {
                subpanel.classList.add('hidden');
                subpanel.style.opacity = '';
                subpanel.style.transform = '';
            }
        }
    }

    getContext() {
        return { target: this.contextTarget, payload: this.contextPayload };
    }

    destroy() {
        clearTimeout(this.subHoverTimer);
        this.close(true);
        if (this.panel) {
            this.panel.removeEventListener('click', this.handlePanelClick);
            this.panel.removeEventListener('mouseover', this.handlePointerOver);
        }
        activeMenus.delete(this);
    }
}

function findMenuForTarget(target) {
    if (!(target instanceof Element)) return null;

    const remoteTrigger = target.closest('[data-lazy-context-menu]');
    if (remoteTrigger) {
        const menuId = remoteTrigger.getAttribute('data-lazy-context-menu');
        const menuRoot = menuId ? document.getElementById(menuId) : null;
        if (menuRoot) {
            return {
                instance: ContextMenuComponent.getOrCreateInstance(menuRoot),
                targetEl: remoteTrigger,
            };
        }
    }

    const localTrigger = target.closest('[data-lazy-context-menu-trigger]');
    if (localTrigger) {
        const menuRoot = localTrigger.closest('[data-lazy-context-menu-root]');
        if (menuRoot) {
            return {
                instance: ContextMenuComponent.getOrCreateInstance(menuRoot),
                targetEl: localTrigger,
            };
        }
    }

    return null;
}

function clearLongPress() {
    clearTimeout(longPressTimer);
    longPressTimer = null;
    longPressOrigin = null;
}

function handleDocumentContextMenu(event) {
    const match = findMenuForTarget(event.target);
    if (!match) return;

    event.preventDefault();
    if (Date.now() - lastTouchOpenAt < 650) {
        return;
    }

    match.instance.open(event.clientX, event.clientY, match.targetEl);
}

function handleDocumentTouchStart(event) {
    if (event.touches.length !== 1) {
        clearLongPress();
        return;
    }

    const match = findMenuForTarget(event.target);
    if (!match || match.instance.disabled) return;

    const touch = event.touches[0];
    longPressOrigin = { x: touch.clientX, y: touch.clientY };

    clearTimeout(longPressTimer);
    longPressTimer = setTimeout(() => {
        lastTouchOpenAt = Date.now();
        match.instance.open(touch.clientX, touch.clientY, match.targetEl);
        clearLongPress();
    }, 480);
}

function handleDocumentTouchMove(event) {
    if (!longPressOrigin || event.touches.length !== 1) {
        clearLongPress();
        return;
    }
    const touch = event.touches[0];
    const dx = Math.abs(touch.clientX - longPressOrigin.x);
    const dy = Math.abs(touch.clientY - longPressOrigin.y);
    if (dx > 10 || dy > 10) {
        clearLongPress();
    }
}

function handleDocumentPointerDown(event) {
    if (!openInstance) return;
    if (event.button === 2) return;
    const target = event.target instanceof Element ? event.target : null;
    if (target && openInstance.panel?.contains(target)) return;
    openInstance.close();
}

function handleDocumentKeyDown(event) {
    if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) && !openInstance) {
        const match = findMenuForTarget(document.activeElement);
        if (match) {
            event.preventDefault();
            const rect = match.targetEl.getBoundingClientRect();
            match.instance.open(rect.left + Math.min(rect.width / 2, 40), rect.top + Math.min(rect.height / 2, 40), match.targetEl);
            const first = getFocusableItems(match.instance.panel)[0];
            first?.focus();
        }
        return;
    }

    if (!openInstance) return;

    if (event.key === 'Escape') {
        event.preventDefault();
        if (openInstance.openSubmenu) {
            const subTrigger = openInstance.openSubmenu.querySelector('[data-lazy-context-menu-subtrigger]');
            openInstance.closeSubmenu();
            subTrigger?.focus();
        } else {
            const returnFocus = openInstance.contextTarget;
            openInstance.close();
            returnFocus?.focus?.();
        }
        return;
    }

    const activeEl = document.activeElement;
    const activeSubpanel = activeEl?.closest?.('[data-lazy-context-menu-subpanel]');
    const scope = activeSubpanel || openInstance.panel;
    const items = getFocusableItems(scope);
    if (items.length === 0) return;

    const currentIdx = items.indexOf(activeEl);

    if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = items[(currentIdx + 1) % items.length];
        next?.focus();
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = items[(currentIdx - 1 + items.length) % items.length];
        prev?.focus();
    } else if (event.key === 'Home') {
        event.preventDefault();
        items[0]?.focus();
    } else if (event.key === 'End') {
        event.preventDefault();
        items[items.length - 1]?.focus();
    } else if (event.key === 'ArrowRight') {
        const submenu = activeEl?.closest?.('[data-lazy-context-menu-submenu]');
        if (submenu && activeEl.hasAttribute('data-lazy-context-menu-subtrigger')) {
            event.preventDefault();
            openInstance.showSubmenu(submenu);
            const subItems = getFocusableItems(submenu.querySelector('[data-lazy-context-menu-subpanel]'));
            subItems[0]?.focus();
        }
    } else if (event.key === 'ArrowLeft' && activeSubpanel) {
        event.preventDefault();
        const submenu = activeSubpanel.closest('[data-lazy-context-menu-submenu]');
        const subTrigger = submenu?.querySelector('[data-lazy-context-menu-subtrigger]');
        openInstance.closeSubmenu();
        subTrigger?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
        if (activeEl && scope.contains(activeEl)) {
            event.preventDefault();
            activeEl.click();
        }
    }
}

function closeAll() {
    clearLongPress();
    if (openInstance) {
        openInstance.close(true);
    }
}

function initAllContextMenus(root = document) {
    root.querySelectorAll('[data-lazy-context-menu-root]').forEach((el) => {
        if (!ContextMenuComponent.getInstance(el)) {
            new ContextMenuComponent(el);
        }
    });
}

function destroyAllContextMenus() {
    closeAll();
    Array.from(activeMenus).forEach((inst) => {
        inst.destroy();
        inst.dispose();
    });
}

function resolveMenu(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    return el ? ContextMenuComponent.getOrCreateInstance(el) : null;
}

window.LazyContextMenu = {
    get: resolveMenu,
    closeAll,
    init: initAllContextMenus,
    destroy: destroyAllContextMenus,
};

if (!window.__lazyContextMenuBound) {
    window.__lazyContextMenuBound = true;
    document.addEventListener('contextmenu', handleDocumentContextMenu);
    document.addEventListener('touchstart', handleDocumentTouchStart, { passive: true });
    document.addEventListener('touchmove', handleDocumentTouchMove, { passive: true });
    document.addEventListener('touchend', clearLongPress, { passive: true });
    document.addEventListener('touchcancel', clearLongPress, { passive: true });
    document.addEventListener('pointerdown', handleDocumentPointerDown);
    document.addEventListener('keydown', handleDocumentKeyDown);
    window.addEventListener('resize', closeAll);
    window.addEventListener('scroll', closeAll, true);
}

const offNavigate = LazyUI.onNavigate(destroyAllContextMenus);
const onNavigated = () => initAllContextMenus(document);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onNavigated, { once: true });
} else {
    initAllContextMenus(document);
}
document.addEventListener('livewire:navigated', onNavigated);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllContextMenus();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', onNavigated);
        document.removeEventListener('livewire:navigated', onNavigated);
    });
}
