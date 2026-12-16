// LazyUI Sheet Manager (LazyBaseComponent + Motion Spring Physics + Stack Levelling + wire:navigate)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const openStack = [];

function getSlideAxis(side) {
    switch (side) {
        case 'left':
            return { prop: 'x', from: '-105%' };
        case 'top':
            return { prop: 'y', from: '-105%' };
        case 'bottom':
            return { prop: 'y', from: '105%' };
        default:
            return { prop: 'x', from: '105%' };
    }
}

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

class SheetComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.sheet';
    static EVENT_PREFIX = 'lazy-sheet-';

    constructor(element) {
        super(element);
        this.controls = [];
    }

    cancelAnimations() {
        this.controls.forEach((ctrl) => ctrl?.stop?.() ?? ctrl?.cancel?.());
        this.controls = [];
    }

    open() {
        const sheet = this.element;
        if (sheet.open) return;

        this.cancelAnimations();
        sheet.showModal();

        if (sheet.dataset.lockScroll !== 'false') {
            LazyUI.scrollLock.lock(sheet);
        }

        const idx = openStack.indexOf(sheet.id);
        if (idx !== -1) openStack.splice(idx, 1);
        openStack.push(sheet.id);
        syncStackAttributes();

        if (prefersReducedMotion()) {
            this.emit('lazy-sheet-opened', { id: sheet.id });
            return;
        }

        const { prop, from } = getSlideAxis(sheet.dataset.side);
        const sheetAnim = animate(
            sheet,
            { [prop]: [from, '0%'] },
            { type: 'spring', stiffness: 360, damping: 28, mass: 0.9 },
        );

        const backdropAnim = sheet.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 280, easing: 'ease-out', fill: 'both', pseudoElement: '::backdrop' },
        );

        this.controls = [sheetAnim, backdropAnim];
        sheetAnim.then(() => {
            this.controls = [];
            sheet.style.transform = '';
            this.emit('lazy-sheet-opened', { id: sheet.id });
        });
    }

    close(immediate = false) {
        const sheet = this.element;
        if (!sheet.open) return;

        LazyUI.floating?.closeIn(sheet);
        this.cancelAnimations();

        const finalize = () => {
            this.controls = [];
            if (sheet.open) {
                sheet.close();
            }
            sheet.style.transform = '';
            LazyUI.scrollLock.unlock(sheet);
            sheet.removeAttribute('data-level');
            sheet.removeAttribute('data-stacked-behind');

            const idx = openStack.indexOf(sheet.id);
            if (idx !== -1) openStack.splice(idx, 1);
            syncStackAttributes();

            this.emit('lazy-sheet-closed', { id: sheet.id });
        };

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const { prop, from } = getSlideAxis(sheet.dataset.side);
        const sheetAnim = animate(
            sheet,
            { [prop]: ['0%', from] },
            { duration: 0.26, ease: [0.32, 0.72, 0, 1] },
        );

        const backdropAnim = sheet.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 240, easing: 'ease-out', fill: 'forwards', pseudoElement: '::backdrop' },
        );

        this.controls = [sheetAnim, backdropAnim];
        sheetAnim.then(finalize);
    }

    toggle() {
        if (this.element.open) {
            this.close();
        } else {
            this.open();
        }
    }
}

function resolveSheetElement(id) {
    if (!id) return null;
    const el = document.getElementById(id);
    return el instanceof HTMLDialogElement && el.hasAttribute('data-lazy-sheet') ? el : null;
}

export const LazySheet = {
    get(id) {
        const el = resolveSheetElement(id);
        return el ? SheetComponent.getOrCreateInstance(el) : null;
    },

    list() {
        pruneStack();
        return Array.from(document.querySelectorAll('dialog[data-lazy-sheet]')).map((el) => {
            const stackIndex = openStack.indexOf(el.id);
            return {
                id: el.id,
                side: el.dataset.side || 'right',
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
        return Boolean(resolveSheetElement(id)?.open);
    },

    open(id) {
        const el = resolveSheetElement(id);
        if (!el) return;
        SheetComponent.getOrCreateInstance(el).open();
    },

    close(id = null, immediate = false) {
        pruneStack();
        const targetId = id ?? openStack.at(-1);
        const el = resolveSheetElement(targetId);
        if (!el) return;
        SheetComponent.getOrCreateInstance(el).close(immediate);
    },

    toggle(id) {
        const el = resolveSheetElement(id);
        if (!el) return;
        SheetComponent.getOrCreateInstance(el).toggle();
    },

    closeAll(immediate = false) {
        pruneStack();
        [...openStack].reverse().forEach((id) => {
            const el = resolveSheetElement(id);
            if (el) {
                SheetComponent.getOrCreateInstance(el).close(immediate);
            }
        });
    },
};

window.LazySheet = LazySheet;

// Central delegated click handlers via LazyUI.on
LazyUI.on('click', '[data-lazy-sheet-open]', (trigger) => {
    LazySheet.open(trigger.getAttribute('data-lazy-sheet-open'));
});

LazyUI.on('click', '[data-lazy-sheet-close]', (trigger) => {
    const rawTarget = trigger.getAttribute('data-lazy-sheet-close')?.trim();
    const explicitTarget =
        rawTarget && rawTarget !== 'data-lazy-sheet-close' && rawTarget !== 'true' && rawTarget !== '1'
            ? resolveSheetElement(rawTarget)
            : null;

    if (explicitTarget) {
        LazySheet.close(explicitTarget.id);
        return;
    }

    const nearest = trigger.closest('dialog[data-lazy-sheet]');
    if (nearest?.id) {
        LazySheet.close(nearest.id);
    }
});

LazyUI.on('click', null, (target) => {
    if (
        target instanceof HTMLDialogElement &&
        target.hasAttribute('data-lazy-sheet') &&
        target.hasAttribute('data-close-outside')
    ) {
        pruneStack();
        if (openStack.at(-1) === target.id) {
            LazySheet.close(target.id);
        }
    }
});

// Intercept Escape in capture phase before native <dialog> close-watcher force-closes without animation
document.addEventListener(
    'keydown',
    (event) => {
        if (event.key !== 'Escape') return;
        pruneStack();
        const topId = openStack.at(-1);
        if (!topId) return;

        const topSheet = resolveSheetElement(topId);
        if (!topSheet) return;

        event.preventDefault();
        event.stopPropagation();

        if (LazyUI.floating?.closeTop(topSheet)) {
            return;
        }

        if (topSheet.dataset.closeEscape !== 'false') {
            LazySheet.close(topId);
        }
    },
    { capture: true },
);

// Fallback for native <dialog> cancel events
document.addEventListener(
    'cancel',
    (event) => {
        if (event.target instanceof HTMLDialogElement && event.target.hasAttribute('data-lazy-sheet')) {
            if (event.cancelable) {
                event.preventDefault();
                pruneStack();
                const topId = openStack.at(-1);
                if (topId === event.target.id && event.target.dataset.closeEscape !== 'false') {
                    LazySheet.close(topId);
                }
            }
        }
    },
    { capture: true },
);

// Custom events for Livewire / JS interop
window.addEventListener('lazy-sheet-open', (event) => {
    LazySheet.open(typeof event.detail === 'string' ? event.detail : event.detail?.id);
});

window.addEventListener('lazy-sheet-close', (event) => {
    LazySheet.close(typeof event.detail === 'string' ? event.detail : event.detail?.id);
});

// Cleanup before Livewire wire:navigate swaps <body>
LazyUI.onNavigate(() => {
    LazySheet.closeAll(true);
});
