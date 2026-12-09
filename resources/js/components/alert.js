// LazyUI Alert Component — Zero-component Promise API (LazyAlert.confirm / choose / error / success) + Declarative <x-lazy::alert>

import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeAlerts = new Set();

function isMobileViewport() {
    return window.matchMedia('(max-width: 639px)').matches;
}

function getVariantIconSvg(variant) {
    if (variant === 'danger') {
        return `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.5v7" /><circle cx="12" cy="17.25" r="1.1" fill="currentColor" stroke="none" /></svg>`;
    }
    if (variant === 'warning') {
        return `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><path d="M12 9v4" /><circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" /></svg>`;
    }
    if (variant === 'success') {
        return `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>`;
    }
    if (variant === 'info') {
        return `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11v6" /><circle cx="12" cy="7.25" r="1.1" fill="currentColor" stroke="none" /></svg>`;
    }
    return `<svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 11v6" /><circle cx="12" cy="7.25" r="1" fill="currentColor" stroke="none" /></svg>`;
}

function getIconBadgeClass(variant) {
    switch (variant) {
        case 'danger':
            return 'bg-danger/15 text-danger ring-1 ring-danger/30';
        case 'warning':
            return 'bg-warning/15 text-warning ring-1 ring-warning/30';
        case 'success':
            return 'bg-success/15 text-success ring-1 ring-success/30';
        case 'info':
            return 'bg-info/15 text-info ring-1 ring-info/30';
        default:
            return 'border border-subtle bg-elevated/60 text-primary';
    }
}

function getActionBtnClass(variant) {
    switch (variant) {
        case 'danger':
            return 'bg-danger text-white hover:bg-danger/90';
        case 'warning':
            return 'bg-warning text-white hover:bg-warning/90';
        case 'success':
            return 'bg-success text-white hover:bg-success/90';
        case 'info':
            return 'bg-info text-white hover:bg-info/90';
        case 'primary':
            return 'bg-accent text-accent-foreground hover:opacity-90';
        default:
            return 'bg-elevated text-primary hover:bg-elevated/80';
    }
}

class AlertComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.alert';

    constructor(element) {
        super(element);
        this.controls = [];
        this.animToken = 0;
        this.onAfterClose = null;

        this.element.addEventListener('cancel', (event) => {
            event.preventDefault();
            if (!this.element.hasAttribute('data-persistent')) {
                this.close();
            } else {
                this.attention();
            }
        });

        this.element.addEventListener('click', (event) => {
            if (event.target === this.element) {
                if (!this.element.hasAttribute('data-persistent')) {
                    this.close();
                } else {
                    this.attention();
                }
            }
        });
    }

    attention() {
        const card = this.element.querySelector('.lazy-alert-card');
        if (!card) return;

        clearTimeout(this.attentionTimer);
        card.setAttribute('data-attention', 'true');
        this.attentionTimer = setTimeout(() => {
            card.removeAttribute('data-attention');
        }, 320);

        const primaryBtn = card.querySelector('[data-lazy-alert-confirm], button:not([data-lazy-alert-close])');
        primaryBtn?.focus?.({ preventScroll: true });

        if (prefersReducedMotion()) return;

        const variant = this.element.getAttribute('data-variant') || 'default';
        const keyframes =
            variant === 'danger'
                ? { scale: [1, 1.02, 0.99, 1], x: [0, -5, 5, -3, 3, 0] }
                : { scale: [1, 1.03, 0.99, 1] };

        const anim = animate(card, keyframes, { duration: 0.28, ease: [0.22, 1, 0.36, 1] });
        anim.then(() => {
            card.style.transform = '';
        });
    }

    cancelAnimations() {
        this.animToken += 1;
        this.controls.forEach((ctrl) => {
            try {
                ctrl?.stop?.();
                ctrl?.cancel?.();
            } catch {
                // Ignore finished animation errors
            }
        });
        this.controls = [];
    }

    open() {
        const dialog = this.element;
        if (dialog.open) return;

        this.cancelAnimations();
        const token = this.animToken;

        LazyUI.scrollLock.lock(dialog);
        dialog.showModal();
        activeAlerts.add(this);

        if (prefersReducedMotion()) {
            this.emit('lazy-alert-opened', { id: dialog.id });
            return;
        }

        const mobile = isMobileViewport();
        const variant = dialog.getAttribute('data-variant') || 'default';
        const iconEl = dialog.querySelector('[data-lazy-alert-icon]');

        let dialogAnim;
        if (variant === 'danger') {
            dialogAnim = animate(
                dialog,
                mobile
                    ? { opacity: [0, 1], y: [24, 0], x: [0, -5, 5, -3, 3, 0] }
                    : { opacity: [0, 1], scale: [0.94, 1], x: [0, -5, 5, -3, 3, 0] },
                { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
            );
        } else {
            dialogAnim = animate(
                dialog,
                mobile ? { opacity: [0, 1], y: [24, 0] } : { opacity: [0, 1], scale: [0.95, 1], y: [8, 0] },
                variant === 'info' || variant === 'default'
                    ? { type: 'spring', stiffness: 380, damping: 24, mass: 0.7 }
                    : { type: 'spring', stiffness: 450, damping: 18, mass: 0.62 },
            );
        }

        const animList = [dialogAnim];

        if (iconEl) {
            let iconAnim;
            if (variant === 'danger') {
                iconAnim = animate(
                    iconEl,
                    { scale: [0.65, 1.08, 1] },
                    { duration: 0.28, delay: 0.05, ease: [0.22, 1, 0.36, 1] },
                );
            } else if (variant === 'warning') {
                iconAnim = animate(
                    iconEl,
                    { scale: [0.75, 1.06, 1], rotate: [0, -8, 8, -4, 0] },
                    { duration: 0.4, delay: 0.06, ease: [0.22, 1, 0.36, 1] },
                );
            } else if (variant === 'success') {
                iconAnim = animate(
                    iconEl,
                    { scale: [0.55, 1.12, 1] },
                    { type: 'spring', stiffness: 520, damping: 16, delay: 0.05 },
                );
            } else {
                iconAnim = animate(
                    iconEl,
                    { scale: [0.85, 1], opacity: [0, 1] },
                    { duration: 0.22, delay: 0.04, ease: [0.22, 1, 0.36, 1] },
                );
            }
            animList.push(iconAnim);
        }

        const backdropAnim = dialog.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: 180, easing: 'ease-out', fill: 'both', pseudoElement: '::backdrop' },
        );

        animList.push(backdropAnim);
        this.controls = animList;
        dialogAnim.then(() => {
            if (token !== this.animToken) return;
            this.controls = [];
            this.emit('lazy-alert-opened', { id: dialog.id });
        });
    }

    close(immediate = false) {
        const dialog = this.element;
        if (!dialog.open) return;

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
            activeAlerts.delete(this);

            this.emit('lazy-alert-closed', { id: dialog.id });
            if (typeof this.onAfterClose === 'function') {
                const cb = this.onAfterClose;
                this.onAfterClose = null;
                cb();
            }
        };

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const mobile = isMobileViewport();
        const dialogAnim = animate(
            dialog,
            mobile ? { opacity: [1, 0], y: [0, 18] } : { opacity: [1, 0], scale: [1, 0.96], y: [0, 6] },
            { duration: 0.14, ease: [0.32, 0.72, 0, 1] },
        );

        const backdropAnim = dialog.animate(
            [{ opacity: 1 }, { opacity: 0 }],
            { duration: 140, easing: 'ease-out', fill: 'forwards', pseudoElement: '::backdrop' },
        );

        this.controls = [dialogAnim, backdropAnim];
        dialogAnim.then(finalize);
    }
}

function normalizeOptions(input, defaults = {}) {
    if (typeof input === 'string') {
        return { ...defaults, title: input };
    }
    return { ...defaults, ...(input || {}) };
}

function fireDynamicAlert(options = {}) {
    return new Promise((resolve) => {
        const variant = ['default', 'info', 'success', 'warning', 'danger'].includes(options.variant)
            ? options.variant
            : 'default';

        const dialog = document.createElement('dialog');
        dialog.setAttribute('data-lazy-alert', '');
        dialog.setAttribute('data-lazy-alert-dynamic', '');
        dialog.setAttribute('data-variant', variant);
        dialog.setAttribute('aria-modal', 'true');
        if (options.persistent) {
            dialog.setAttribute('data-persistent', '');
        }
        dialog.className = 'lazy-alert bg-transparent p-0 text-primary outline-none';

        const card = document.createElement('div');
        card.className = 'lazy-alert-card lazy-surface relative w-full overflow-hidden rounded-2xl bg-card px-6 pt-6 pb-5 text-center';
        card.setAttribute('data-variant', variant);

        const handle = document.createElement('span');
        handle.className = 'mx-auto mb-4 block h-1 w-8 rounded-full bg-subtle/80 sm:hidden';
        handle.setAttribute('aria-hidden', 'true');
        card.appendChild(handle);

        if (variant !== 'default') {
            const tint = document.createElement('div');
            tint.className = 'lazy-alert-tint pointer-events-none absolute inset-x-0 top-0 h-28';
            tint.setAttribute('aria-hidden', 'true');
            card.appendChild(tint);
        }

        const iconCircle = document.createElement('div');
        iconCircle.setAttribute('data-lazy-alert-icon', '');
        iconCircle.className = `relative mx-auto mb-4 flex size-12 items-center justify-center rounded-full ${getIconBadgeClass(variant)}`;
        iconCircle.innerHTML = options.icon || getVariantIconSvg(variant);
        card.appendChild(iconCircle);

        if (options.title) {
            const titleEl = document.createElement('h3');
            titleEl.className = 'relative text-base font-medium tracking-tight text-primary';
            titleEl.textContent = options.title;
            card.appendChild(titleEl);
        }

        if (options.description) {
            const descEl = document.createElement('p');
            descEl.className = 'relative mx-auto mt-1.5 max-w-[32ch] text-xs leading-relaxed text-muted';
            descEl.textContent = options.description;
            card.appendChild(descEl);
        }

        let settled = false;
        let resolvedValue = options.defaultCancelResult ?? false;

        const instance = AlertComponent.getOrCreateInstance(dialog);
        const finish = (val) => {
            if (settled) return;
            settled = true;
            resolvedValue = val;
            instance.close();
        };

        instance.onAfterClose = () => {
            instance.dispose();
            dialog.remove();
            resolve(resolvedValue);
        };

        const isMultiChoice = Array.isArray(options.actions) && options.actions.length > 0;
        const actionsList = isMultiChoice
            ? options.actions
            : options.confirmText
              ? [{ label: options.confirmText, value: true, variant: options.confirmVariant || (variant === 'default' ? 'primary' : variant) }]
              : [];

        if (!isMultiChoice && actionsList.length === 1 && options.cancelText) {
            // Side-by-side 2-column footer for standard confirm / danger dialogs
            const row = document.createElement('div');
            row.className = 'relative mt-6 grid grid-cols-2 gap-2.5';

            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border border-subtle/80 bg-elevated/50 px-4 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary';
            cancelBtn.textContent = options.cancelText;
            cancelBtn.addEventListener('click', () => finish(options.defaultCancelResult ?? false));

            const act = actionsList[0];
            const confirmBtn = document.createElement('button');
            confirmBtn.type = 'button';
            confirmBtn.className = `inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-medium transition-colors ${getActionBtnClass(act.variant || 'primary')}`;
            confirmBtn.textContent = act.label;
            confirmBtn.addEventListener('click', () => finish(act.value !== undefined ? act.value : true));

            row.appendChild(cancelBtn);
            row.appendChild(confirmBtn);
            card.appendChild(row);
        } else if (actionsList.length > 0) {
            // Stacked choices + subtle inline cancel inside the same card
            const actionsWrap = document.createElement('div');
            actionsWrap.className = 'relative mt-5 flex flex-col gap-2';

            actionsList.forEach((act) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-medium transition-colors ${getActionBtnClass(act.variant || 'default')}`;
                btn.textContent = act.label;
                btn.addEventListener('click', () => finish(act.value !== undefined ? act.value : true));
                actionsWrap.appendChild(btn);
            });

            if (options.cancelText) {
                const cancelBtn = document.createElement('button');
                cancelBtn.type = 'button';
                cancelBtn.className = 'mt-0.5 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-medium text-muted transition-colors hover:bg-elevated/70 hover:text-primary';
                cancelBtn.textContent = options.cancelText;
                cancelBtn.addEventListener('click', () => finish(options.defaultCancelResult ?? false));
                actionsWrap.appendChild(cancelBtn);
            }

            card.appendChild(actionsWrap);
        } else if (options.cancelText) {
            // Single-button alert (e.g. Ok)
            const singleWrap = document.createElement('div');
            singleWrap.className = 'relative mt-6';

            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border border-subtle/80 bg-elevated/50 px-4 text-xs font-medium text-primary transition-colors hover:bg-elevated';
            cancelBtn.textContent = options.cancelText;
            cancelBtn.addEventListener('click', () => finish(options.defaultCancelResult ?? false));

            singleWrap.appendChild(cancelBtn);
            card.appendChild(singleWrap);
        }

        dialog.appendChild(card);
        document.body.appendChild(dialog);
        instance.open();
    });
}

function resolveAlert(id) {
    const el = document.getElementById(id);
    if (!el || el.tagName !== 'DIALOG') return null;
    return AlertComponent.getOrCreateInstance(el);
}

export const LazyAlert = {
    open(id) {
        resolveAlert(id)?.open();
    },

    close(id = null) {
        if (id) {
            resolveAlert(id)?.close();
            return;
        }
        const last = Array.from(activeAlerts).pop();
        last?.close();
    },

    closeAll() {
        Array.from(activeAlerts).forEach((inst) => inst.close(true));
    },

    fire(options) {
        return fireDynamicAlert(normalizeOptions(options, { confirmText: 'Ok' }));
    },

    confirm(options) {
        return fireDynamicAlert(
            normalizeOptions(options, {
                variant: 'default',
                title: 'Confirm',
                confirmText: 'Confirm',
                cancelText: 'Cancel',
                persistent: false,
                defaultCancelResult: false,
            }),
        );
    },

    choose(options) {
        return fireDynamicAlert(
            normalizeOptions(options, {
                variant: 'default',
                cancelText: 'Cancel',
                defaultCancelResult: null,
            }),
        );
    },

    error(options) {
        return fireDynamicAlert(
            normalizeOptions(options, {
                variant: 'danger',
                confirmText: null,
                cancelText: 'Ok',
                defaultCancelResult: true,
            }),
        );
    },

    danger(options) {
        return this.confirm(normalizeOptions(options, { variant: 'danger', confirmText: 'Delete', cancelText: 'Cancel' }));
    },

    warning(options) {
        return fireDynamicAlert(
            normalizeOptions(options, {
                variant: 'warning',
                confirmText: null,
                cancelText: 'Ok',
                defaultCancelResult: true,
            }),
        );
    },

    success(options) {
        return fireDynamicAlert(
            normalizeOptions(options, {
                variant: 'success',
                confirmText: null,
                cancelText: 'Ok',
                defaultCancelResult: true,
            }),
        );
    },

    info(options) {
        return fireDynamicAlert(
            normalizeOptions(options, {
                variant: 'info',
                confirmText: null,
                cancelText: 'Ok',
                defaultCancelResult: true,
            }),
        );
    },
};

window.LazyAlert = LazyAlert;

LazyUI.on('click', '[data-lazy-alert-open]', (trigger) => {
    const id = trigger.getAttribute('data-lazy-alert-open');
    if (id) LazyAlert.open(id);
});

LazyUI.on('click', '[data-lazy-alert-close]', (btn) => {
    const dialog = btn.closest('dialog[data-lazy-alert]');
    if (dialog) AlertComponent.getOrCreateInstance(dialog).close();
});

LazyUI.on('click', '[data-lazy-alert-confirm]', (btn) => {
    const dialog = btn.closest('dialog[data-lazy-alert]');
    if (!dialog) return;
    const inst = AlertComponent.getOrCreateInstance(dialog);
    inst.emit('lazy-alert-confirmed', { id: dialog.id });
    inst.close();
});

function initAutoOpenAlerts() {
    document.querySelectorAll('dialog[data-lazy-alert][data-auto-open]').forEach((dialog) => {
        AlertComponent.getOrCreateInstance(dialog).open();
    });
}

document.addEventListener('livewire:navigated', initAutoOpenAlerts);
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAutoOpenAlerts);
} else {
    initAutoOpenAlerts();
}

LazyUI.onNavigate(() => {
    LazyAlert.closeAll();
});

export default AlertComponent;
