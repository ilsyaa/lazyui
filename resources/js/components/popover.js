// LazyUI Popover Manager (Click/Hover Triggers, 8 Placements, Arrow, Interactive Content & wire:navigate)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

let activePopover = null;

function positionPopover(trigger, panel, arrow, preferred = 'bottom', offset = 8) {
    if (!trigger || !panel) return 'bottom';

    const rect = trigger.getBoundingClientRect();
    panel.style.transform = 'none';
    panel.style.top = '0px';
    panel.style.left = '0px';

    const origin = panel.getBoundingClientRect();
    const panelWidth = panel.offsetWidth || 288;
    const panelHeight = panel.offsetHeight || 180;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const pad = 8;

    let left = rect.left;
    let top = rect.bottom + offset;
    let placement = 'bottom';

    if (preferred === 'left' || preferred === 'right') {
        const spaceRight = vw - rect.right - pad;
        const spaceLeft = rect.left - pad;
        const goLeft = preferred === 'left' ? spaceLeft >= panelWidth + offset || spaceLeft > spaceRight : spaceRight < panelWidth + offset && spaceLeft > spaceRight;

        left = goLeft ? rect.left - panelWidth - offset : rect.right + offset;
        top = rect.top + rect.height / 2 - panelHeight / 2;
        placement = goLeft ? 'left' : 'right';
    } else {
        const wantsTop = preferred.startsWith('top');
        const spaceBelow = vh - rect.bottom - pad;
        const spaceAbove = rect.top - pad;
        const flipTop = wantsTop ? spaceAbove >= panelHeight + offset || spaceAbove > spaceBelow : spaceBelow < panelHeight + offset && spaceAbove > spaceBelow;

        top = flipTop ? rect.top - panelHeight - offset : rect.bottom + offset;
        placement = flipTop ? 'top' : 'bottom';

        if (preferred.endsWith('start')) {
            left = rect.left;
        } else if (preferred.endsWith('end')) {
            left = rect.right - panelWidth;
        } else {
            left = rect.left + rect.width / 2 - panelWidth / 2;
        }
    }

    left = Math.max(pad, Math.min(left, vw - panelWidth - pad));
    top = Math.max(pad, Math.min(top, vh - panelHeight - pad));

    panel.style.left = `${left - origin.left}px`;
    panel.style.top = `${top - origin.top}px`;
    panel.style.transform = '';
    panel.dataset.placement = placement;

    if (arrow) {
        const arrowSize = 10;
        const triggerCenterX = rect.left + rect.width / 2;
        const triggerCenterY = rect.top + rect.height / 2;

        arrow.style.top = '';
        arrow.style.bottom = '';
        arrow.style.left = '';
        arrow.style.right = '';

        if (placement === 'bottom' || placement === 'top') {
            const arrowLeft = Math.max(12, Math.min(triggerCenterX - left - arrowSize / 2, panelWidth - 22));
            arrow.style.left = `${arrowLeft}px`;
            if (placement === 'bottom') {
                arrow.style.top = `-${arrowSize / 2}px`;
            } else {
                arrow.style.bottom = `-${arrowSize / 2}px`;
            }
        } else {
            const arrowTop = Math.max(12, Math.min(triggerCenterY - top - arrowSize / 2, panelHeight - 22));
            arrow.style.top = `${arrowTop}px`;
            if (placement === 'right') {
                arrow.style.left = `-${arrowSize / 2}px`;
            } else {
                arrow.style.right = `-${arrowSize / 2}px`;
            }
        }
    }

    return placement;
}

class PopoverComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.popover';
    static EVENT_PREFIX = 'lazy-popover-';

    constructor(element) {
        super(element);
        this.isOpen = false;
        this.animControl = null;
        this.hoverTimer = null;
        this.repositionBound = () => this.position();

        this.triggerEl = element.querySelector('[data-lazy-popover-trigger]');
        this.panel = element.querySelector('[data-lazy-popover-panel]');
        this.arrow = element.querySelector('[data-lazy-popover-arrow]');
        this.positionName = element.dataset.position || 'bottom';
        this.triggerMode = element.dataset.trigger || 'click';
        this.offset = Number.parseInt(element.dataset.offset || '8', 10) || 8;
        this.closeOutside = element.hasAttribute('data-close-outside');
        this.closeEscape = element.dataset.closeEscape !== 'false';
    }

    position() {
        if (!this.isOpen || !this.triggerEl || !this.panel) return;
        positionPopover(this.triggerEl, this.panel, this.arrow, this.positionName, this.offset);
    }

    scheduleHoverOpen() {
        clearTimeout(this.hoverTimer);
        this.hoverTimer = setTimeout(() => this.open(), 90);
    }

    scheduleHoverClose() {
        clearTimeout(this.hoverTimer);
        this.hoverTimer = setTimeout(() => this.close(), 140);
    }

    open() {
        clearTimeout(this.hoverTimer);
        if (this.isOpen || !this.panel || !this.triggerEl) return;
        if (activePopover && activePopover !== this) {
            activePopover.close(true);
        }

        this.animControl?.stop?.();
        this.isOpen = true;
        activePopover = this;

        this.element.setAttribute('data-open', 'true');
        this.triggerEl.setAttribute('aria-expanded', 'true');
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

        this.emit('lazy-popover-opened', { id: this.element.id });

        if (!prefersReducedMotion()) {
            const placement = this.panel.dataset.placement;
            const yOffset = placement === 'top' ? 6 : placement === 'bottom' ? -6 : 0;
            const xOffset = placement === 'left' ? 6 : placement === 'right' ? -6 : 0;
            const originMap = { top: 'bottom center', bottom: 'top center', left: 'center right', right: 'center left' };
            this.panel.style.transformOrigin = originMap[placement] || 'top center';
            this.animControl = animate(
                this.panel,
                { opacity: [0, 1], x: [xOffset, 0], y: [yOffset, 0], scale: [0.95, 1] },
                { type: 'spring', stiffness: 450, damping: 17, mass: 0.58 },
            );
        }
    }

    close(immediate = false, restoreFocus = false) {
        clearTimeout(this.hoverTimer);
        if (!this.isOpen || !this.panel) return;

        this.isOpen = false;
        if (activePopover === this) activePopover = null;
        LazyUI.floating?.closeIn(this.panel);
        LazyUI.floating?.markClosing(this.panel);

        this.element.removeAttribute('data-open');
        this.triggerEl?.setAttribute('aria-expanded', 'false');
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
            this.emit('lazy-popover-closed', { id: this.element.id });
        };

        if (restoreFocus) {
            const focusTarget = this.triggerEl?.querySelector('button, a, [tabindex]') || this.triggerEl;
            focusTarget?.focus?.();
        }

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const placement = this.panel.dataset.placement;
        const yOffset = placement === 'top' ? 4 : placement === 'bottom' ? -4 : 0;
        const xOffset = placement === 'left' ? 4 : placement === 'right' ? -4 : 0;
        const originMap = { top: 'bottom center', bottom: 'top center', left: 'center right', right: 'center left' };
        this.panel.style.transformOrigin = originMap[placement] || 'top center';
        this.animControl = animate(
            this.panel,
            { opacity: [1, 0], x: [0, xOffset], y: [0, yOffset], scale: [1, 0.98] },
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

function resolvePopover(id) {
    if (!id) return null;
    const el = document.getElementById(id);
    const root = el?.closest('[data-lazy-popover]') ?? (el?.hasAttribute('data-lazy-popover') ? el : null);
    return root ? PopoverComponent.getOrCreateInstance(root) : null;
}

export const LazyPopover = {
    get(id) {
        return resolvePopover(id);
    },
    open(id) {
        resolvePopover(id)?.open();
    },
    close(id = null) {
        if (id) {
            resolvePopover(id)?.close();
        } else {
            activePopover?.close();
        }
    },
    toggle(id) {
        resolvePopover(id)?.toggle();
    },
    closeAll() {
        activePopover?.close(true);
    },
};

window.LazyPopover = LazyPopover;

// Click trigger
LazyUI.on('click', '[data-lazy-popover-trigger]', (trigger) => {
    const root = trigger.closest('[data-lazy-popover]');
    if (!root) return;
    const instance = PopoverComponent.getOrCreateInstance(root);
    if (instance.triggerMode === 'hover') {
        instance.open();
    } else {
        instance.toggle();
    }
});

// Close buttons (handles Laravel Blade boolean attribute `data-lazy-popover-close="data-lazy-popover-close"`)
LazyUI.on('click', '[data-lazy-popover-close]', (btn) => {
    const rawTarget = btn.getAttribute('data-lazy-popover-close')?.trim();
    const explicit =
        rawTarget && rawTarget !== 'data-lazy-popover-close' && rawTarget !== 'true' && rawTarget !== '1'
            ? resolvePopover(rawTarget)
            : null;

    if (explicit) {
        explicit.close();
        return;
    }

    const root = btn.closest('[data-lazy-popover]');
    if (root) {
        PopoverComponent.getOrCreateInstance(root).close();
    }
});

// Hover trigger support
document.addEventListener('mouseover', (event) => {
    if (!(event.target instanceof Element)) return;
    const root = event.target.closest('[data-lazy-popover][data-trigger="hover"]');
    if (!root) return;
    if (event.target.closest('[data-lazy-popover-trigger], [data-lazy-popover-panel]')) {
        PopoverComponent.getOrCreateInstance(root).scheduleHoverOpen();
    }
});

document.addEventListener('mouseout', (event) => {
    if (!(event.target instanceof Element)) return;
    const root = event.target.closest('[data-lazy-popover][data-trigger="hover"]');
    if (!root) return;
    const related = event.relatedTarget;
    if (related instanceof Node && root.contains(related)) return;
    PopoverComponent.getOrCreateInstance(root).scheduleHoverClose();
});

// Outside click
LazyUI.on('click', null, (target) => {
    if (!activePopover || !activePopover.closeOutside) return;
    if (target instanceof Node && !activePopover.element.contains(target)) {
        activePopover.close();
    }
});

// Escape key
LazyUI.on('keydown', null, (_target, event) => {
    if (event.key !== 'Escape' || !activePopover) return;
    if (LazyUI.floating?.hasOpen(activePopover.panel, activePopover.panel)) return;
    if (!activePopover.closeEscape) return;
    event.preventDefault();
    event.stopPropagation();
    activePopover.close(false, true);
});

LazyUI.onNavigate(() => {
    LazyPopover.closeAll();
});
