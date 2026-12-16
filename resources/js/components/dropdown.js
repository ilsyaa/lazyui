// LazyUI Dropdown Manager (Viewport-Aware Positioning, Submenus, Keyboard Nav & wire:navigate)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

let activeDropdown = null;

function positionFloating(anchor, panel, preferred = 'bottom-start', offset = 6) {
    if (!anchor || !panel) return 'bottom';

    const rect = anchor.getBoundingClientRect();
    panel.style.transform = 'none';
    panel.style.top = '0px';
    panel.style.left = '0px';

    const origin = panel.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || 224;
    const panelHeight = panel.offsetHeight || 200;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    let left = rect.left;
    let top = rect.bottom + offset;
    let placement = 'bottom';

    if (preferred === 'left' || preferred === 'right') {
        const spaceRight = vw - rect.right - pad;
        const spaceLeft = rect.left - pad;
        const goLeft = preferred === 'left' ? spaceLeft >= panelWidth || spaceLeft > spaceRight : spaceRight < panelWidth && spaceLeft > spaceRight;

        left = goLeft ? rect.left - panelWidth - offset : rect.right + offset;
        top = Math.max(pad, Math.min(rect.top - 4, vh - panelHeight - pad));
        placement = goLeft ? 'left' : 'right';
    } else {
        const wantsTop = preferred.startsWith('top');
        const wantsEnd = preferred.endsWith('end');

        const spaceBelow = vh - rect.bottom - pad;
        const spaceAbove = rect.top - pad;
        const flipTop = wantsTop ? spaceAbove >= panelHeight || spaceAbove > spaceBelow : spaceBelow < panelHeight && spaceAbove > spaceBelow;

        top = flipTop ? rect.top - panelHeight - offset : rect.bottom + offset;
        left = wantsEnd ? rect.right - panelWidth : rect.left;
        placement = flipTop ? 'top' : 'bottom';
    }

    left = Math.max(pad, Math.min(left, vw - panelWidth - pad));
    top = Math.max(pad, Math.min(top, vh - panelHeight - pad));

    panel.style.left = `${left - origin.left}px`;
    panel.style.top = `${top - origin.top}px`;
    panel.style.transform = '';

    return placement;
}

function positionSubmenu(parentPanel, subTrigger, subPanel, offset = 6) {
    if (!parentPanel || !subTrigger || !subPanel) return;

    const parentRect = parentPanel.getBoundingClientRect();
    const triggerRect = subTrigger.getBoundingClientRect();

    subPanel.style.transform = 'none';
    subPanel.style.top = '0px';
    subPanel.style.left = '0px';

    const origin = subPanel.getBoundingClientRect();
    const panelWidth = subPanel.offsetWidth || 192;
    const panelHeight = subPanel.offsetHeight || 160;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    const spaceRight = vw - parentRect.right - pad;
    const spaceLeft = parentRect.left - pad;
    const goLeft = spaceRight < panelWidth + offset && spaceLeft > spaceRight;

    let left = goLeft ? parentRect.left - panelWidth - offset : parentRect.right + offset;
    let top = triggerRect.top - 4;

    left = Math.max(pad, Math.min(left, vw - panelWidth - pad));
    top = Math.max(pad, Math.min(top, vh - panelHeight - pad));

    subPanel.style.left = `${left - origin.left}px`;
    subPanel.style.top = `${top - origin.top}px`;
    subPanel.style.transform = '';
}

class DropdownComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.dropdown';
    static EVENT_PREFIX = 'lazy-dropdown-';

    constructor(element) {
        super(element);
        this.isOpen = false;
        this.highlightedIndex = -1;
        this.animControl = null;
        this.openSubmenu = null;
        this.repositionBound = () => this.position();

        this.trigger = element.querySelector('[data-lazy-dropdown-trigger]');
        this.panel = element.querySelector('[data-lazy-dropdown-panel]');
        this.positionName = element.dataset.position || 'bottom-start';
        this.offset = Number.parseInt(element.dataset.offset || '6', 10) || 6;
        this.matchTrigger = element.hasAttribute('data-match-trigger');
    }

    position() {
        if (!this.isOpen || !this.trigger || !this.panel) return;
        if (this.matchTrigger) {
            this.panel.style.width = `${this.trigger.getBoundingClientRect().width}px`;
        }
        const placement = positionFloating(this.trigger, this.panel, this.positionName, this.offset);
        this.panel.dataset.placement = placement;

        if (this.openSubmenu) {
            const subTrigger = this.openSubmenu.querySelector('[data-lazy-dropdown-subtrigger]');
            const subPanel = this.openSubmenu.querySelector('[data-lazy-dropdown-subpanel]');
            positionSubmenu(this.panel, subTrigger, subPanel, 6);
        }
    }

    getItems() {
        if (!this.panel) return [];
        return [
            ...this.panel.querySelectorAll(':scope > [data-lazy-scroll] [data-lazy-dropdown-item], :scope > [data-lazy-scroll] [data-lazy-dropdown-subtrigger]'),
        ].filter((el) => {
            if (el.closest('[data-lazy-dropdown-subpanel]')) return false;
            return !el.disabled && el.getAttribute('aria-disabled') !== 'true';
        });
    }

    setHighlight(index) {
        const items = this.getItems();
        items.forEach((el) => el.removeAttribute('data-highlighted'));

        if (items.length === 0) {
            this.highlightedIndex = -1;
            return;
        }

        const clamped = ((index % items.length) + items.length) % items.length;
        this.highlightedIndex = clamped;
        const target = items[clamped];
        target.setAttribute('data-highlighted', 'true');
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'nearest' });
    }

    openSubmenuEl(submenuEl) {
        if (!submenuEl || this.openSubmenu === submenuEl) return;
        this.closeSubmenu();

        const subTrigger = submenuEl.querySelector('[data-lazy-dropdown-subtrigger]');
        const subPanel = submenuEl.querySelector('[data-lazy-dropdown-subpanel]');
        if (!subTrigger || !subPanel) return;

        this.openSubmenu = submenuEl;
        subTrigger.setAttribute('aria-expanded', 'true');
        subPanel.classList.remove('hidden');
        LazyUI.floating?.promote(subPanel, {
            onClose: () => this.closeSubmenu(),
        });
        positionSubmenu(this.panel, subTrigger, subPanel, 6);
        LazyUI.scrollbar?.init(subPanel);
    }

    closeSubmenu() {
        if (!this.openSubmenu) return;
        const subTrigger = this.openSubmenu.querySelector('[data-lazy-dropdown-subtrigger]');
        const subPanel = this.openSubmenu.querySelector('[data-lazy-dropdown-subpanel]');
        subTrigger?.setAttribute('aria-expanded', 'false');
        LazyUI.floating?.demote(subPanel);
        subPanel?.classList.add('hidden');
        this.openSubmenu = null;
    }

    open() {
        if (this.isOpen || !this.panel || !this.trigger) return;
        if (activeDropdown && activeDropdown !== this) {
            activeDropdown.close(true);
        }

        this.animControl?.stop?.();
        this.isOpen = true;
        activeDropdown = this;

        this.element.setAttribute('data-open', 'true');
        this.trigger.setAttribute('aria-expanded', 'true');
        if (!prefersReducedMotion()) {
            this.panel.style.opacity = '0';
        }
        this.panel.classList.remove('hidden');
        LazyUI.floating?.promote(this.panel, {
            onClose: (imm) => this.close(imm, !imm),
        });
        this.position();

        const scrollArea = this.panel.querySelector('[data-lazy-scroll]');
        LazyUI.scrollbar?.init(this.panel);
        if (scrollArea) {
            requestAnimationFrame(() => LazyUI.scrollbar?.refresh(scrollArea));
        }

        window.addEventListener('scroll', this.repositionBound, true);
        window.addEventListener('resize', this.repositionBound);

        this.emit('lazy-dropdown-opened', { id: this.element.id });

        if (!prefersReducedMotion()) {
            const isTop = this.panel.dataset.placement === 'top';
            const yOffset = isTop ? 6 : -6;
            this.panel.style.transformOrigin = isTop ? 'bottom center' : 'top center';
            this.animControl = animate(
                this.panel,
                { opacity: [0, 1], y: [yOffset, 0], scale: [0.95, 1] },
                { type: 'spring', stiffness: 450, damping: 17, mass: 0.58 },
            );
        }
    }

    close(immediate = false, restoreFocus = false) {
        if (!this.isOpen || !this.panel) return;

        this.isOpen = false;
        if (activeDropdown === this) activeDropdown = null;
        LazyUI.floating?.markClosing(this.panel);

        this.closeSubmenu();
        this.element.removeAttribute('data-open');
        this.trigger?.setAttribute('aria-expanded', 'false');
        this.getItems().forEach((el) => el.removeAttribute('data-highlighted'));
        this.highlightedIndex = -1;

        window.removeEventListener('scroll', this.repositionBound, true);
        window.removeEventListener('resize', this.repositionBound);

        this.animControl?.stop?.();
        const finalize = () => {
            if (this.isOpen) return;
            LazyUI.floating?.demote(this.panel);
            this.panel.classList.add('hidden');
            this.panel.style.opacity = '';
            this.panel.style.transform = '';
            this.panel.style.transformOrigin = '';
            this.emit('lazy-dropdown-closed', { id: this.element.id });
        };

        if (restoreFocus) {
            const focusTarget = this.trigger?.querySelector('button, a, [tabindex]') || this.trigger;
            focusTarget?.focus?.();
        }

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const isTop = this.panel.dataset.placement === 'top';
        const yOffset = isTop ? 4 : -4;
        this.panel.style.transformOrigin = isTop ? 'bottom center' : 'top center';
        this.animControl = animate(
            this.panel,
            { opacity: [1, 0], y: [0, yOffset], scale: [1, 0.98] },
            { duration: 0.11, ease: [0.32, 0.72, 0, 1] },
        );
        this.animControl.then(finalize);
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
}

function resolveDropdown(id) {
    if (!id) return null;
    const el = document.getElementById(id);
    const root = el?.closest('[data-lazy-dropdown]') ?? (el?.hasAttribute('data-lazy-dropdown') ? el : null);
    return root ? DropdownComponent.getOrCreateInstance(root) : null;
}

export const LazyDropdown = {
    get(id) {
        return resolveDropdown(id);
    },
    open(id) {
        resolveDropdown(id)?.open();
    },
    close(id = null) {
        if (id) {
            resolveDropdown(id)?.close();
        } else {
            activeDropdown?.close();
        }
    },
    toggle(id) {
        resolveDropdown(id)?.toggle();
    },
    closeAll() {
        activeDropdown?.close(true);
    },
};

window.LazyDropdown = LazyDropdown;

LazyUI.on('click', '[data-lazy-dropdown-trigger]', (trigger) => {
    const root = trigger.closest('[data-lazy-dropdown]');
    if (!root) return;
    DropdownComponent.getOrCreateInstance(root).toggle();
});

LazyUI.on('click', '[data-lazy-dropdown-item]', (item) => {
    if (item.disabled || item.getAttribute('aria-disabled') === 'true') return;
    if (item.hasAttribute('data-keep-open')) return;

    const root = item.closest('[data-lazy-dropdown]');
    if (root) {
        DropdownComponent.getOrCreateInstance(root).close();
    }
});

LazyUI.on('click', '[data-lazy-dropdown-subtrigger]', (subTrigger, event) => {
    event.stopPropagation();
    const root = subTrigger.closest('[data-lazy-dropdown]');
    const submenu = subTrigger.closest('[data-lazy-dropdown-submenu]');
    if (!root || !submenu) return;
    const instance = DropdownComponent.getOrCreateInstance(root);
    if (instance.openSubmenu === submenu) {
        instance.closeSubmenu();
    } else {
        instance.openSubmenuEl(submenu);
    }
});

// Hover submenu open
document.addEventListener('mouseover', (event) => {
    if (!activeDropdown || !(event.target instanceof Element)) return;
    if (!activeDropdown.element.contains(event.target)) return;

    const submenu = event.target.closest('[data-lazy-dropdown-submenu]');
    if (submenu) {
        activeDropdown.openSubmenuEl(submenu);
    } else if (event.target.closest('[data-lazy-dropdown-item]')) {
        activeDropdown.closeSubmenu();
    }
});

// Close when clicking outside
LazyUI.on('click', null, (target) => {
    if (!activeDropdown) return;
    if (target instanceof Node && !activeDropdown.element.contains(target)) {
        activeDropdown.close();
    }
});

// Keyboard navigation
LazyUI.on('keydown', '[data-lazy-dropdown]', (root, event) => {
    const instance = DropdownComponent.getOrCreateInstance(root);

    if (!instance.isOpen) {
        if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && event.target.closest('[data-lazy-dropdown-trigger]')) {
            event.preventDefault();
            instance.open();
            requestAnimationFrame(() => instance.setHighlight(0));
        }
        return;
    }

    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (instance.openSubmenu) {
            const subTrigger = instance.openSubmenu.querySelector('[data-lazy-dropdown-subtrigger]');
            instance.closeSubmenu();
            subTrigger?.focus();
        } else {
            instance.close(false, true);
        }
    } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        instance.setHighlight(instance.highlightedIndex + 1);
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        instance.setHighlight(instance.highlightedIndex <= 0 ? instance.getItems().length - 1 : instance.highlightedIndex - 1);
    } else if (event.key === 'Home') {
        event.preventDefault();
        instance.setHighlight(0);
    } else if (event.key === 'End') {
        event.preventDefault();
        instance.setHighlight(instance.getItems().length - 1);
    } else if (event.key === 'ArrowRight') {
        const sub = document.activeElement?.closest('[data-lazy-dropdown-submenu]');
        if (sub) {
            event.preventDefault();
            instance.openSubmenuEl(sub);
            const firstSub = sub.querySelector('[data-lazy-dropdown-subpanel] [data-lazy-dropdown-item]');
            firstSub?.focus();
        }
    } else if (event.key === 'ArrowLeft' && instance.openSubmenu) {
        event.preventDefault();
        const subTrigger = instance.openSubmenu.querySelector('[data-lazy-dropdown-subtrigger]');
        instance.closeSubmenu();
        subTrigger?.focus();
    } else if (event.key === 'Tab') {
        instance.close(true);
    }
});

LazyUI.onNavigate(() => {
    LazyDropdown.closeAll();
});
