// LazyUI Dialog Manager (LazyBaseComponent + Motion Spring Physics + Stack Levelling + wire:navigate)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const openStack = [];

function pruneStack() {
    for (let i = openStack.length - 1; i >= 0; i--) {
        const el = document.getElementById(openStack[i]);
        if (!(el instanceof HTMLDialogElement) || !el.isConnected || !el.open) {
            openStack.splice(i, 1);
        }
    }
}

function syncStackAttributes() {
    pruneStack();
    const topIndex = openStack.length - 1;

    openStack.forEach((id, index) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.setAttribute('data-level', String(index + 1));
        el.toggleAttribute('data-stacked-behind', index < topIndex);
    });
}

class DialogComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.dialog';
    static EVENT_PREFIX = 'lazy-dialog-';

    constructor(element) {
        super(element);
        this.controls = [];
        this.animToken = 0;
    }

    cancelAnimations() {
        this.animToken += 1;
        this.controls.forEach((ctrl) => ctrl?.stop?.() ?? ctrl?.cancel?.());
        this.controls = [];
    }

    open() {
        const dialog = this.element;
        if (dialog.open) return;

        this.cancelAnimations();
        const token = this.animToken;
        dialog.style.opacity = '';
        dialog.style.transform = '';
        dialog.showModal();

        if (dialog.dataset.lockScroll !== 'false') {
            LazyUI.scrollLock.lock(dialog);
        }

        const idx = openStack.indexOf(dialog.id);
        if (idx !== -1) openStack.splice(idx, 1);
        openStack.push(dialog.id);
        syncStackAttributes();

        LazyUI.scrollbar?.init(dialog);
        requestAnimationFrame(() => {
            dialog.querySelectorAll('[data-lazy-scroll]').forEach((el) => LazyUI.scrollbar?.refresh(el));
        });

        if (prefersReducedMotion()) {
            this.emit('lazy-dialog-opened', { id: dialog.id });
            return;
        }

        const dialogAnim = animate(
            dialog,
            { opacity: [0, 1], scale: [0.95, 1], y: [8, 0] },
            { type: 'spring', stiffness: 450, damping: 18, mass: 0.62 },
        );

        const backdropAnim = dialog.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 220, easing: 'ease-out', fill: 'both', pseudoElement: '::backdrop' },
        );

        this.controls = [dialogAnim, backdropAnim];
        dialogAnim.then(() => {
            if (token !== this.animToken) return;
            this.controls = [];
            dialog.style.transform = '';
            this.emit('lazy-dialog-opened', { id: dialog.id });
        });
    }

    close(immediate = false) {
        const dialog = this.element;
        if (!dialog.open) return;

        LazyUI.floating?.closeIn(dialog);
        this.cancelAnimations();
        const token = this.animToken;

        const finalize = () => {
            if (!immediate && token !== this.animToken) return;
            this.controls = [];
            if (dialog.open) {
                dialog.close();
            }
            dialog.style.opacity = '';
            dialog.style.transform = '';
            LazyUI.scrollLock.unlock(dialog);
            dialog.removeAttribute('data-level');
            dialog.removeAttribute('data-stacked-behind');

            const idx = openStack.indexOf(dialog.id);
            if (idx !== -1) openStack.splice(idx, 1);
            syncStackAttributes();

            this.emit('lazy-dialog-closed', { id: dialog.id });
        };

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const dialogAnim = animate(
            dialog,
            { opacity: [1, 0], scale: [1, 0.97], y: [0, 6] },
            { duration: 0.14, ease: [0.32, 0.72, 0, 1] },
        );

        const backdropAnim = dialog.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 140, easing: 'ease-out', fill: 'forwards', pseudoElement: '::backdrop' },
        );

        this.controls = [dialogAnim, backdropAnim];
        dialogAnim.then(finalize);
    }

    toggle() {
        if (this.element.open) {
            this.close();
        } else {
            this.open();
        }
    }
}

function resolveDialogElement(id) {
    if (!id) return null;
    const el = document.getElementById(id);
    return el instanceof HTMLDialogElement && el.hasAttribute('data-lazy-dialog') ? el : null;
}

export const LazyDialog = {
    get(id) {
        const el = resolveDialogElement(id);
        return el ? DialogComponent.getOrCreateInstance(el) : null;
    },

    list() {
        pruneStack();
        return Array.from(document.querySelectorAll('dialog[data-lazy-dialog]')).map((el) => {
            const stackIndex = openStack.indexOf(el.id);
            return {
                id: el.id,
                position: el.dataset.position || 'center',
                backdrop: el.dataset.backdrop || 'dim',
                open: el.open,
                level: stackIndex === -1 ? 0 : stackIndex + 1,
                element: el,
            };
        });
    },

    active() {
        pruneStack();
        return [...openStack];
    },

    isOpen(id) {
        return Boolean(resolveDialogElement(id)?.open);
    },

    open(id) {
        const el = resolveDialogElement(id);
        if (!el) return;
        DialogComponent.getOrCreateInstance(el).open();
    },

    close(id = null, immediate = false) {
        pruneStack();
        const targetId = id ?? openStack.at(-1);
        const el = resolveDialogElement(targetId);
        if (!el) return;
        DialogComponent.getOrCreateInstance(el).close(immediate);
    },

    toggle(id) {
        const el = resolveDialogElement(id);
        if (!el) return;
        DialogComponent.getOrCreateInstance(el).toggle();
    },

    closeAll(immediate = false) {
        pruneStack();
        [...openStack].reverse().forEach((id) => {
            const el = resolveDialogElement(id);
            if (el) {
                DialogComponent.getOrCreateInstance(el).close(immediate);
            }
        });
    },
};

window.LazyDialog = LazyDialog;

// Central delegated click handlers via LazyUI.on
LazyUI.on('click', '[data-lazy-dialog-open]', (trigger) => {
    LazyDialog.open(trigger.getAttribute('data-lazy-dialog-open'));
});

LazyUI.on('click', '[data-lazy-dialog-close]', (trigger) => {
    const rawTarget = trigger.getAttribute('data-lazy-dialog-close')?.trim();
    const explicitTarget =
        rawTarget && rawTarget !== 'data-lazy-dialog-close' && rawTarget !== 'true' && rawTarget !== '1'
            ? resolveDialogElement(rawTarget)
            : null;

    if (explicitTarget) {
        LazyDialog.close(explicitTarget.id);
        return;
    }

    const nearest = trigger.closest('dialog[data-lazy-dialog]');
    if (nearest?.id) {
        LazyDialog.close(nearest.id);
    }
});

let pointerDownTarget = null;

document.addEventListener(
    'pointerdown',
    (event) => {
        pointerDownTarget = event.target;
    },
    { capture: true },
);

LazyUI.on('click', null, (target) => {
    if (
        target instanceof HTMLDialogElement &&
        pointerDownTarget === target &&
        target.hasAttribute('data-lazy-dialog') &&
        target.hasAttribute('data-close-outside')
    ) {
        pruneStack();
        if (openStack.at(-1) === target.id) {
            LazyDialog.close(target.id);
        }
    }
    pointerDownTarget = null;
});

// Intercept Escape in capture phase before native <dialog> close-watcher force-closes without animation
document.addEventListener(
    'keydown',
    (event) => {
        if (event.key !== 'Escape') return;
        pruneStack();
        const topId = openStack.at(-1);
        if (!topId) return;

        const topDialog = resolveDialogElement(topId);
        if (!topDialog) return;

        event.preventDefault();
        event.stopPropagation();

        if (LazyUI.floating?.closeTop(topDialog)) {
            return;
        }

        if (topDialog.dataset.closeEscape !== 'false') {
            LazyDialog.close(topId);
        }
    },
    { capture: true },
);

// Fallback for native <dialog> cancel events
document.addEventListener(
    'cancel',
    (event) => {
        if (event.target instanceof HTMLDialogElement && event.target.hasAttribute('data-lazy-dialog')) {
            if (event.cancelable) {
                event.preventDefault();
                pruneStack();
                const topId = openStack.at(-1);
                if (topId === event.target.id && event.target.dataset.closeEscape !== 'false') {
                    LazyDialog.close(topId);
                }
            }
        }
    },
    { capture: true },
);

// Custom events for Livewire / JS interop
window.addEventListener('lazy-dialog-open', (event) => {
    LazyDialog.open(typeof event.detail === 'string' ? event.detail : event.detail?.id);
});

window.addEventListener('lazy-dialog-close', (event) => {
    LazyDialog.close(typeof event.detail === 'string' ? event.detail : event.detail?.id);
});

// Cleanup before Livewire wire:navigate swaps <body>
LazyUI.onNavigate(() => {
    LazyDialog.closeAll(true);
});
