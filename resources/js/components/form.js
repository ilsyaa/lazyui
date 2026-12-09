import { LazyUI } from '../core/index.js';

const SUBMIT_BUTTON_SELECTOR = 'button[type="submit"], button:not([type]), input[type="submit"]';
const CONTROL_SELECTOR = 'input:not([type="hidden"]), select, textarea, button';
const formListeners = new WeakMap();

function isLivewireForm(form) {
    return Array.from(form.attributes).some((attr) => attr.name.startsWith('wire:submit'));
}

function getEffectiveMethod(form) {
    const spoof = form.querySelector('input[name="_method"]')?.value;
    return String(spoof || form.getAttribute('method') || 'GET').toUpperCase();
}

function getCsrfToken(form) {
    return (
        form.querySelector('input[name="_token"]')?.value ||
        document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ||
        ''
    );
}

function resolveSubmitter(form, event) {
    if (event.submitter instanceof HTMLElement) {
        return event.submitter;
    }

    const active = document.activeElement;
    if (active instanceof HTMLElement && form.contains(active) && active.matches(SUBMIT_BUTTON_SELECTOR)) {
        return active;
    }

    return null;
}

function buildDetail(form, type, submitter = null, extra = {}) {
    const intent = submitter && 'value' in submitter && submitter.name ? submitter.value : null;

    return {
        type,
        id: form.id || null,
        form,
        submitter,
        submitterName: submitter && 'name' in submitter && submitter.name ? submitter.name : null,
        intent,
        method: getEffectiveMethod(form),
        action: form.getAttribute('action') || null,
        ...extra,
    };
}

function emitFormEvent(form, type, submitter = null, extra = {}, cancelable = false) {
    const detail = buildDetail(form, type, submitter, extra);
    const customEvent = new CustomEvent('lazy-form', {
        bubbles: true,
        cancelable,
        detail,
    });

    const listeners = formListeners.get(form);
    if (listeners?.size) {
        for (const entry of [...listeners]) {
            if (entry.filterType && entry.filterType !== type) {
                continue;
            }
            const result = entry.filterType
                ? entry.callback(detail, customEvent)
                : entry.callback(type, detail, customEvent);
            if (result === false && cancelable) {
                customEvent.preventDefault();
            }
        }
    }

    const allowed = form.dispatchEvent(customEvent);
    return {
        allowed,
        detail,
    };
}

function syncSubmitterMirror(form, submitter) {
    form.querySelectorAll('input[data-lazy-submitter-mirror]').forEach((el) => el.remove());

    if (!submitter || !('name' in submitter) || !submitter.name || submitter.disabled) {
        return;
    }

    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = submitter.name;
    hidden.value = submitter.value ?? '';
    hidden.setAttribute('data-lazy-submitter-mirror', '');
    form.appendChild(hidden);
}

function lockControls(form, disableAllControls) {
    if (form.dataset.submitting !== 'true' || !form.isConnected) {
        return;
    }

    const selector = disableAllControls ? CONTROL_SELECTOR : SUBMIT_BUTTON_SELECTOR;
    form.querySelectorAll(selector).forEach((el) => {
        if (el.hasAttribute('data-lazy-submitter-mirror')) {
            return;
        }
        if (el.disabled) {
            return;
        }
        el.disabled = true;
        el.dataset.lazyLocked = 'true';
    });
}

function unlockForm(form) {
    delete form.dataset.submitting;
    form.removeAttribute('aria-busy');

    form.querySelectorAll('input[data-lazy-submitter-mirror]').forEach((el) => el.remove());

    form.querySelectorAll('[data-lazy-submitter-active]').forEach((btn) => {
        btn.removeAttribute('data-lazy-submitter-active');
        btn.removeAttribute('data-submitting');
        btn.removeAttribute('aria-busy');
    });

    form.querySelectorAll('[data-lazy-locked="true"]').forEach((el) => {
        el.disabled = false;
        delete el.dataset.lazyLocked;
    });
}

function hideAjaxErrors(form) {
    const box = form.querySelector('[data-lazy-form-errors]');
    if (box) {
        box.hidden = true;
        const list = box.querySelector('[data-lazy-form-error-list]');
        if (list) list.innerHTML = '';
    }
}

function renderAjaxErrors(form, data, fallbackMessage) {
    if (form.dataset.errorSummary !== 'true') {
        return;
    }

    const box = form.querySelector('[data-lazy-form-errors]');
    const list = box?.querySelector('[data-lazy-form-error-list]');
    if (!box || !list) {
        return;
    }

    const messages = [];
    if (data?.errors && typeof data.errors === 'object') {
        Object.values(data.errors).forEach((fieldErrors) => {
            if (Array.isArray(fieldErrors)) {
                fieldErrors.forEach((msg) => messages.push(String(msg)));
            }
        });
    } else if (fallbackMessage) {
        messages.push(String(fallbackMessage));
    }

    if (messages.length === 0) {
        return;
    }

    list.innerHTML = '';
    messages.forEach((msg) => {
        const li = document.createElement('li');
        li.textContent = msg;
        list.appendChild(li);
    });
    box.hidden = false;
}

function resetForm(form, silent = false) {
    if (!(form instanceof HTMLFormElement)) {
        return;
    }

    const submitter = form.querySelector('[data-lazy-submitter-active]') || null;
    unlockForm(form);

    if (!silent) {
        emitFormEvent(form, 'reset', submitter);
    }
}

function finishForm(form, options = {}) {
    if (!(form instanceof HTMLFormElement)) {
        return;
    }

    const submitter = form.querySelector('[data-lazy-submitter-active]') || null;
    unlockForm(form);

    emitFormEvent(form, 'after-submit', submitter, {
        status: options.status || 'success',
        httpStatus: options.httpStatus ?? null,
        response: options.response ?? null,
        errors: options.errors ?? null,
        error: options.error ?? null,
    });
}

function resetAllForms() {
    document.querySelectorAll('form[data-lazy-form][data-submitting="true"]').forEach((form) => resetForm(form, true));
}

function requestConfirmation(form, message) {
    if (window.LazyAlert?.confirm) {
        const method = getEffectiveMethod(form);
        const variant = form.dataset.confirmVariant || (method === 'DELETE' ? 'danger' : 'default');
        const title = form.dataset.confirmTitle || (method === 'DELETE' ? 'Confirm deletion' : 'Confirm action');
        const confirmText = variant === 'danger' ? 'Delete' : 'Confirm';

        return window.LazyAlert.confirm({
            variant,
            title,
            description: message,
            confirmText,
        });
    }

    return Promise.resolve(window.confirm(message));
}

async function submitAjaxForm(form, formData) {
    const rawAction = form.getAttribute('action') || window.location.href;
    const htmlMethod = String(form.getAttribute('method') || 'POST').toUpperCase();
    const csrf = getCsrfToken(form);

    let url = rawAction;
    const fetchOptions = {
        method: htmlMethod === 'GET' ? 'GET' : 'POST',
        headers: {
            Accept: 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            ...(csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
        },
        credentials: 'same-origin',
    };

    if (fetchOptions.method === 'GET') {
        const params = new URLSearchParams();
        for (const [k, v] of formData.entries()) {
            if (typeof v === 'string') {
                params.append(k, v);
            }
        }
        const sep = url.includes('?') ? '&' : '?';
        const qs = params.toString();
        if (qs) url = `${url}${sep}${qs}`;
    } else {
        fetchOptions.body = formData;
    }

    try {
        const res = await fetch(url, fetchOptions);
        const contentType = res.headers.get('content-type') || '';
        const data = contentType.includes('application/json') ? await res.json().catch(() => null) : await res.text();

        if (!res.ok) {
            const errorMsg =
                (data && typeof data === 'object' && data.message) || res.statusText || `Request failed (${res.status})`;
            renderAjaxErrors(form, data, errorMsg);
            finishForm(form, {
                status: 'error',
                httpStatus: res.status,
                response: data,
                errors: data?.errors ?? null,
                error: errorMsg,
            });
            return;
        }

        finishForm(form, {
            status: 'success',
            httpStatus: res.status,
            response: data,
        });
    } catch (err) {
        const errorMsg = err?.message || 'Network error occurred.';
        renderAjaxErrors(form, null, errorMsg);
        finishForm(form, {
            status: 'error',
            httpStatus: 0,
            response: null,
            error: errorMsg,
        });
    }
}

const offSubmit = LazyUI.on('submit', 'form[data-lazy-form]', (form, event) => {
    if (event.defaultPrevented) {
        return;
    }

    if (form.dataset.submitting === 'true') {
        event.preventDefault();
        return;
    }

    const submitter = resolveSubmitter(form, event);
    const formData = new FormData(form, submitter || undefined);

    // 1. Cancelable pre-submit lifecycle event
    if (form.dataset.lazyConfirmed !== 'true') {
        const { allowed } = emitFormEvent(form, 'before-submit', submitter, { event, formData }, true);
        if (!allowed || event.defaultPrevented) {
            event.preventDefault();
            emitFormEvent(form, 'cancelled', submitter, { reason: 'before-submit' });
            return;
        }
    }

    // 2. Optional confirmation guard (uses LazyAlert if installed, else native window.confirm)
    const confirmMessage = form.dataset.confirm;
    if (confirmMessage && form.dataset.lazyConfirmed !== 'true') {
        if (window.LazyAlert?.confirm) {
            event.preventDefault();
            requestConfirmation(form, confirmMessage).then((confirmed) => {
                if (!confirmed) {
                    emitFormEvent(form, 'cancelled', submitter, { reason: 'confirm' });
                    return;
                }
                form.dataset.lazyConfirmed = 'true';
                if (typeof form.requestSubmit === 'function') {
                    form.requestSubmit(submitter && form.contains(submitter) ? submitter : undefined);
                } else {
                    syncSubmitterMirror(form, submitter);
                    form.submit();
                }
            });
            return;
        }

        if (!window.confirm(confirmMessage)) {
            event.preventDefault();
            emitFormEvent(form, 'cancelled', submitter, { reason: 'confirm' });
            return;
        }
    }
    delete form.dataset.lazyConfirmed;

    const isAjax = form.dataset.ajax === 'true' && !isLivewireForm(form);
    const preventDouble = form.dataset.preventDoubleSubmit === 'true' || isAjax;
    const disableAllControls = form.dataset.disableOnSubmit === 'true';

    // Preserve clicked submit button's name/value (e.g. Save & Stay vs Save & Exit)
    // before buttons/controls are disabled on the next tick.
    syncSubmitterMirror(form, submitter);

    // Refresh FormData after submitter mirror if needed for AJAX
    if (isAjax) {
        hideAjaxErrors(form);
        if (submitter && 'name' in submitter && submitter.name && !formData.has(submitter.name)) {
            formData.append(submitter.name, submitter.value ?? '');
        }
    }

    const shouldLock = (preventDouble || disableAllControls) && (!isLivewireForm(form) || disableAllControls);

    if (shouldLock) {
        form.dataset.submitting = 'true';
        form.setAttribute('aria-busy', 'true');

        if (submitter) {
            submitter.setAttribute('data-lazy-submitter-active', 'true');
            submitter.setAttribute('data-submitting', 'true');
            submitter.setAttribute('aria-busy', 'true');
        }

        // Defer disabling until after the browser constructs the native FormData payload.
        setTimeout(() => lockControls(form, disableAllControls), 0);
    }

    // 3. Submitting lifecycle event
    emitFormEvent(form, 'submitting', submitter, {
        event,
        formData,
        finish: (opts) => finishForm(form, opts),
        reset: () => resetForm(form),
    });

    // 4. Built-in AJAX mode (unless user already intercepted via event.preventDefault())
    if (isAjax && !event.defaultPrevented) {
        event.preventDefault();
        submitAjaxForm(form, formData);
    }
});

const offReset = LazyUI.on('reset', 'form[data-lazy-form]', (form) => {
    hideAjaxErrors(form);
    emitFormEvent(form, 'reset', null, { reason: 'native-reset' });
});

const onPageShow = () => resetAllForms();
window.addEventListener('pageshow', onPageShow);

const offNavigate = LazyUI.onNavigate(resetAllForms);

// Emit after-submit and unlock Livewire forms once their commit finishes
let livewireHookCleanup = null;
const registerLivewireHook = () => {
    if (livewireHookCleanup || !window.Livewire?.hook) {
        return;
    }
    livewireHookCleanup = window.Livewire.hook('commit', ({ succeed, fail }) => {
        const release = (status) => {
            document.querySelectorAll('form[data-lazy-form][data-submitting="true"]').forEach((form) => {
                if (isLivewireForm(form)) {
                    finishForm(form, { status });
                }
            });
        };
        succeed(() => release('success'));
        fail(() => release('error'));
    });
};

if (window.Livewire) {
    registerLivewireHook();
} else {
    document.addEventListener('livewire:init', registerLivewireHook, { once: true });
}

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        resetAllForms();
        offSubmit?.();
        offReset?.();
        offNavigate?.();
        window.removeEventListener('pageshow', onPageShow);
        document.removeEventListener('livewire:init', registerLivewireHook);
    });
}

function resolveForm(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    return el instanceof HTMLFormElement ? el : el?.closest?.('form') ?? null;
}

function createFormHandle(form) {
    const handle = {
        element: form,
        on(typeOrHandler, maybeHandler) {
            const filterType = typeof typeOrHandler === 'string' ? typeOrHandler : null;
            const callback = typeof typeOrHandler === 'function' ? typeOrHandler : maybeHandler;
            if (typeof callback !== 'function') {
                return () => {};
            }

            let listeners = formListeners.get(form);
            if (!listeners) {
                listeners = new Set();
                formListeners.set(form, listeners);
            }

            const entry = { filterType, callback };
            listeners.add(entry);

            return () => {
                listeners.delete(entry);
                if (listeners.size === 0) {
                    formListeners.delete(form);
                }
            };
        },
        off(typeOrHandler, maybeHandler) {
            const listeners = formListeners.get(form);
            if (!listeners) return;

            const filterType = typeof typeOrHandler === 'string' ? typeOrHandler : null;
            const callback = typeof typeOrHandler === 'function' ? typeOrHandler : maybeHandler;

            listeners.forEach((entry) => {
                if (entry.callback === callback && (filterType === null || entry.filterType === filterType)) {
                    listeners.delete(entry);
                }
            });

            if (listeners.size === 0) {
                formListeners.delete(form);
            }
        },
        finish(options = {}) {
            finishForm(form, options);
            return handle;
        },
        reset() {
            resetForm(form);
            return handle;
        },
    };

    return handle;
}

export const LazyForm = {
    get(target) {
        const form = resolveForm(target);
        return form ? createFormHandle(form) : null;
    },
    resetAll: resetAllForms,
};

window.LazyForm = LazyForm;
