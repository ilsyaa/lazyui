// LazyUI Toast Manager (Status Badges, Swipe-to-Dismiss, FLIP Stack, Fluent Handle & Livewire Interop)
import { animate, LazyUI, prefersReducedMotion } from '../core/index.js';

let counter = 0;
const activeToasts = new Map();

const STATUS_ICONS = {
    default:
        '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    success:
        '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    danger:
        '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
    warning:
        '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/></svg>',
    info:
        '<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>',
    loading:
        '<svg class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9"/></svg>',
};

function ensureContainer() {
    let container = document.querySelector('[data-lazy-toast-container]');
    if (container) {
        if (container.parentElement !== document.body) {
            document.body.appendChild(container);
        }
        return container;
    }

    container = document.createElement('div');
    container.setAttribute('data-lazy-toast-container', '');
    container.setAttribute('data-position', 'bottom-right');
    container.setAttribute('data-duration', '4000');
    container.setAttribute('data-max', '4');
    container.setAttribute('aria-live', 'polite');
    container.setAttribute('aria-relevant', 'additions text');
    container.className =
        'lazy-toast-container fixed z-80 pointer-events-none flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5';
    document.body.appendChild(container);
    return container;
}

function getContainerConfig(container) {
    return {
        position: container.dataset.position || 'bottom-right',
        duration: Number.parseInt(container.dataset.duration ?? '4000', 10),
        max: Math.max(1, Number.parseInt(container.dataset.max || '4', 10) || 4),
        pauseOnHover: container.hasAttribute('data-pause-on-hover'),
    };
}

function normalizeOptions(input, extra = {}, defaults = {}) {
    const base = typeof input === 'string' ? { title: input } : { ...(input || {}) };
    const extraOpts = typeof extra === 'number' ? { duration: extra } : { ...(extra || {}) };
    return {
        title: '',
        description: null,
        variant: 'default',
        dismissible: true,
        action: null,
        ...defaults,
        ...base,
        ...extraOpts,
    };
}

function renderToastContent(el, opts, id) {
    el.innerHTML = '';
    const variant = opts.variant || 'default';
    el.dataset.variant = variant;

    const hasDesc = Boolean(opts.description);
    el.classList.toggle('items-center', !hasDesc);
    el.classList.toggle('items-start', hasDesc);

    const badge = document.createElement('span');
    badge.className = `lazy-toast-badge ${hasDesc ? 'mt-0.5' : ''} inline-flex size-8 shrink-0 items-center justify-center rounded-xl`;
    badge.innerHTML = STATUS_ICONS[variant] || STATUS_ICONS.default;
    el.appendChild(badge);

    const body = document.createElement('div');
    body.className = 'min-w-0 flex-1';

    if (opts.title) {
        const titleEl = document.createElement('p');
        titleEl.className = 'text-sm font-medium leading-5 text-primary';
        titleEl.textContent = opts.title;
        body.appendChild(titleEl);
    }

    if (opts.description) {
        const descEl = document.createElement('p');
        descEl.className = 'mt-0.5 text-xs leading-relaxed text-secondary';
        descEl.textContent = opts.description;
        body.appendChild(descEl);
    }

    if (opts.action && opts.action.label && hasDesc) {
        const actionWrap = document.createElement('div');
        actionWrap.className = 'mt-2';
        actionWrap.appendChild(createActionButton(opts.action, id));
        body.appendChild(actionWrap);
    }

    el.appendChild(body);

    if (opts.action && opts.action.label && !hasDesc) {
        el.appendChild(createActionButton(opts.action, id));
    }

    if (opts.dismissible !== false) {
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', 'Dismiss');
        closeBtn.className =
            'lazy-toast-close -mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-primary';
        closeBtn.innerHTML =
            '<svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
        closeBtn.addEventListener('click', () => LazyToast.dismiss(id));
        el.appendChild(closeBtn);
    }

    const progress = document.createElement('div');
    progress.className = 'lazy-toast-progress hidden';
    const progressBar = document.createElement('div');
    progressBar.className = 'lazy-toast-progress-bar';
    progress.appendChild(progressBar);
    el.appendChild(progress);
}

function createActionButton(action, id) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
        'inline-flex shrink-0 items-center rounded-lg bg-elevated px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-elevated/80';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
        action.onClick?.(id);
        if (action.dismiss !== false) {
            LazyToast.dismiss(id);
        }
    });
    return btn;
}

function attachSwipeDismiss(el, id) {
    let startX = 0;
    let deltaX = 0;
    let dragging = false;

    el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('button, a')) return;
        startX = e.clientX;
        deltaX = 0;
        dragging = true;
        el.setPointerCapture?.(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        deltaX = e.clientX - startX;
        el.style.transform = `translateX(${deltaX}px)`;
        el.style.opacity = String(Math.max(0.25, 1 - Math.abs(deltaX) / 160));
    });

    const endDrag = () => {
        if (!dragging) return;
        dragging = false;

        if (Math.abs(deltaX) > 72) {
            LazyToast.dismiss(id);
        } else {
            animate(el, { x: [deltaX, 0], opacity: [Number(el.style.opacity) || 1, 1] }, { duration: 0.18, ease: 'easeOut' });
        }
    };

    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
}

function scheduleTimer(record, duration) {
    clearTimeout(record.timer);
    record.timer = null;
    record.remaining = duration;
    record.progressAnim?.cancel?.();
    record.progressAnim = null;

    const progressWrap = record.el.querySelector('.lazy-toast-progress');
    const progressBar = record.el.querySelector('.lazy-toast-progress-bar');

    if (!Number.isFinite(duration) || duration <= 0) {
        progressWrap?.classList.add('hidden');
        return;
    }

    progressWrap?.classList.remove('hidden');
    if (progressBar && typeof progressBar.animate === 'function') {
        record.progressAnim = progressBar.animate(
            [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
            { duration, easing: 'linear', fill: 'forwards' },
        );
    }

    record.startedAt = Date.now();
    record.timer = setTimeout(() => LazyToast.dismiss(record.id), duration);
}

function pauseTimer(record) {
    if (!record.timer) return;
    clearTimeout(record.timer);
    record.timer = null;
    record.progressAnim?.pause?.();
    const elapsed = Date.now() - record.startedAt;
    record.remaining = Math.max(0, record.remaining - elapsed);
}

function resumeTimer(record) {
    if (record.timer || !Number.isFinite(record.remaining) || record.remaining <= 0) return;
    record.startedAt = Date.now();
    record.progressAnim?.play?.();
    record.timer = setTimeout(() => LazyToast.dismiss(record.id), record.remaining);
}

function createHandle(id) {
    return {
        id,
        update(patch = {}) {
            LazyToast.update(id, patch);
            return this;
        },
        success(title, extra = {}) {
            LazyToast.update(id, normalizeOptions(title, extra, { variant: 'success', duration: 4000 }));
            return this;
        },
        error(title, extra = {}) {
            LazyToast.update(id, normalizeOptions(title, extra, { variant: 'danger', duration: 5000 }));
            return this;
        },
        warning(title, extra = {}) {
            LazyToast.update(id, normalizeOptions(title, extra, { variant: 'warning', duration: 4500 }));
            return this;
        },
        info(title, extra = {}) {
            LazyToast.update(id, normalizeOptions(title, extra, { variant: 'info', duration: 4000 }));
            return this;
        },
        dismiss() {
            LazyToast.dismiss(id);
        },
    };
}

function animateStackFLIP(mutateFn) {
    if (prefersReducedMotion()) {
        mutateFn();
        return;
    }

    const beforeRects = new Map();
    activeToasts.forEach((record, id) => {
        if (!record.dismissing && record.el.isConnected) {
            record.flipAnim?.stop?.();
            record.el.style.transform = '';
            beforeRects.set(id, record.el.getBoundingClientRect().top);
        }
    });

    mutateFn();

    beforeRects.forEach((oldTop, id) => {
        const record = activeToasts.get(id);
        if (!record || record.dismissing || !record.el.isConnected) return;

        const newTop = record.el.getBoundingClientRect().top;
        const deltaY = oldTop - newTop;
        if (Math.abs(deltaY) < 1) return;

        record.flipAnim = animate(
            record.el,
            { y: [deltaY, 0] },
            { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 },
        );
    });
}

function enforceMaxVisible(container, max) {
    const ids = [...activeToasts.keys()];
    while (ids.length > max) {
        const oldestId = ids.shift();
        if (oldestId) {
            LazyToast.dismiss(oldestId, true);
        }
    }
}

export const LazyToast = {
    show(input, extra = {}) {
        const container = ensureContainer();
        const cfg = getContainerConfig(container);
        const opts = normalizeOptions(input, extra);
        const duration = opts.duration !== undefined ? opts.duration : cfg.duration;

        counter += 1;
        const id = opts.id || `lazy-toast-${counter}`;

        if (activeToasts.has(id)) {
            this.update(id, opts);
            return createHandle(id);
        }

        const el = document.createElement('div');
        el.id = id;
        el.setAttribute('role', 'status');
        el.className =
            'lazy-toast-item lazy-surface pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 text-primary';

        renderToastContent(el, opts, id);
        if (opts.dismissible !== false) {
            attachSwipeDismiss(el, id);
        }

        const record = {
            id,
            el,
            opts: { ...opts, duration },
            timer: null,
            remaining: duration,
            startedAt: 0,
            dismissing: false,
        };

        el.addEventListener('mouseenter', () => {
            if (getContainerConfig(container).pauseOnHover) {
                pauseTimer(record);
            }
        });
        el.addEventListener('mouseleave', () => {
            if (getContainerConfig(container).pauseOnHover) {
                resumeTimer(record);
            }
        });

        if (document.querySelector('dialog:modal')) {
            LazyUI.floating?.bringToTop(container);
        } else {
            LazyUI.floating?.promote(container, { dismissible: false });
        }

        animateStackFLIP(() => {
            activeToasts.set(id, record);
            container.appendChild(el);
            enforceMaxVisible(container, cfg.max);
        });
        scheduleTimer(record, duration);

        if (!prefersReducedMotion()) {
            const isTop = cfg.position.startsWith('top');
            animate(
                el,
                { opacity: [0, 1], y: [isTop ? -14 : 14, 0], scale: [0.95, 1] },
                { type: 'spring', stiffness: 420, damping: 30, mass: 0.8 },
            );
        }

        return createHandle(id);
    },

    update(id, patch = {}) {
        const record = activeToasts.get(id);
        if (!record || record.dismissing) return;

        const container = ensureContainer();
        const cfg = getContainerConfig(container);
        const nextOpts = { ...record.opts, ...patch };
        record.opts = nextOpts;

        animateStackFLIP(() => {
            renderToastContent(record.el, nextOpts, id);
        });

        const nextDuration = patch.duration !== undefined ? patch.duration : nextOpts.variant === 'loading' ? 0 : cfg.duration;
        scheduleTimer(record, nextDuration);
    },

    success(title, extra = {}) {
        return this.show(normalizeOptions(title, extra, { variant: 'success' }));
    },

    error(title, extra = {}) {
        return this.show(normalizeOptions(title, extra, { variant: 'danger' }));
    },

    warning(title, extra = {}) {
        return this.show(normalizeOptions(title, extra, { variant: 'warning' }));
    },

    info(title, extra = {}) {
        return this.show(normalizeOptions(title, extra, { variant: 'info' }));
    },

    loading(title, extra = {}) {
        return this.show(normalizeOptions(title, extra, { variant: 'loading', duration: 0, dismissible: false }));
    },

    async promise(promiseOrFn, messages = {}) {
        const handle = this.loading(messages.loading || 'Loading...');
        try {
            const target = typeof promiseOrFn === 'function' ? promiseOrFn() : promiseOrFn;
            const result = await target;
            const successMsg = typeof messages.success === 'function' ? messages.success(result) : messages.success || 'Completed';
            handle.success(successMsg);
            return result;
        } catch (err) {
            const errorMsg = typeof messages.error === 'function' ? messages.error(err) : messages.error || 'Something went wrong';
            handle.error(errorMsg);
            throw err;
        }
    },

    dismiss(id = null, immediate = false) {
        const targetId = id ?? [...activeToasts.keys()].at(-1);
        if (!targetId) return;

        const record = activeToasts.get(targetId);
        if (!record || record.dismissing) return;

        record.dismissing = true;
        clearTimeout(record.timer);
        activeToasts.delete(targetId);

        const removeEl = () => {
            animateStackFLIP(() => {
                record.el.remove();
            });
            const host = document.querySelector('[data-lazy-toast-container]');
            if (host && activeToasts.size === 0 && host.children.length === 0) {
                LazyUI.floating?.demote(host);
            }
        };
        if (immediate || prefersReducedMotion()) {
            removeEl();
            return;
        }

        const container = document.querySelector('[data-lazy-toast-container]');
        const isTop = (container?.dataset.position || 'bottom-right').startsWith('top');
        const anim = animate(
            record.el,
            { opacity: [1, 0], y: [0, isTop ? -8 : 8], scale: [1, 0.94] },
            { duration: 0.16, ease: [0.32, 0.72, 0, 1] },
        );
        anim.then(removeEl);
    },

    clear() {
        [...activeToasts.keys()].forEach((id) => this.dismiss(id, true));
    },

    setPosition(position) {
        const container = ensureContainer();
        container.dataset.position = position;
    },
};

window.LazyToast = LazyToast;

function consumeFlashToasts() {
    document.querySelectorAll('[data-lazy-toast-flash]').forEach((script) => {
        try {
            const items = JSON.parse(script.textContent || '[]');
            script.remove();
            if (Array.isArray(items)) {
                items.forEach((item) => LazyToast.show(item));
            }
        } catch {
            script.remove();
        }
    });
}

window.addEventListener('lazy-toast', (event) => {
    const detail = event.detail;
    if (!detail) return;
    const payload = Array.isArray(detail) ? detail[0] : detail;
    if (payload) {
        LazyToast.show(payload);
    }
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', consumeFlashToasts);
} else {
    consumeFlashToasts();
}

document.addEventListener('livewire:navigated', consumeFlashToasts);
