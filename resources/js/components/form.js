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

function getExternalControls(form, selector = null) {
    if (!form.id) {
        return [];
    }
    const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(form.id) : form.id.replace(/"/g, '\\"');
    return Array.from(document.querySelectorAll(`[form="${escapedId}"]`)).filter(
        (el) => !form.contains(el) && (!selector || el.matches(selector)),
    );
}

function lockControls(form, disableAllControls) {
    if (form.dataset.submitting !== 'true' || !form.isConnected) {
        return;
    }

    const selector = disableAllControls ? CONTROL_SELECTOR : SUBMIT_BUTTON_SELECTOR;
    const controls = [...form.querySelectorAll(selector), ...getExternalControls(form, selector)];

    controls.forEach((el) => {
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

    const activeSubmitters = [
        ...form.querySelectorAll('[data-lazy-submitter-active]'),
        ...getExternalControls(form, '[data-lazy-submitter-active]'),
    ];
    activeSubmitters.forEach((btn) => {
        btn.removeAttribute('data-lazy-submitter-active');
        btn.removeAttribute('data-submitting');
        btn.removeAttribute('aria-busy');
    });

    const lockedControls = [
        ...form.querySelectorAll('[data-lazy-locked="true"]'),
        ...getExternalControls(form, '[data-lazy-locked="true"]'),
    ];
    lockedControls.forEach((el) => {
        el.disabled = false;
        delete el.dataset.lazyLocked;
    });
}

const FIELD_CONTAINER_SELECTOR = [
    '.lazy-input',
    '.lazy-textarea',
    '[data-lazy-select]',
    '[data-lazy-number]',
    '[data-lazy-datepicker]',
    '[data-lazy-timepicker]',
    '[data-lazy-colorpicker]',
    '[data-lazy-autocomplete]',
    '[data-lazy-tiptap]',
    '[data-lazy-otp]',
].join(', ');

const INVALID_TRIGGER_SELECTOR = [
    '.lazy-select-trigger',
    '.lazy-datepicker-trigger',
    '.lazy-timepicker-trigger',
    '.lazy-colorpicker-trigger',
].join(', ');

function findFieldContainer(control) {
    return control.closest(FIELD_CONTAINER_SELECTOR) || control.parentElement || control;
}

function clearContainerError(container) {
    if (!container) return;

    container.querySelectorAll('[data-lazy-ajax-invalid="true"]').forEach((el) => {
        el.removeAttribute('aria-invalid');
        delete el.dataset.lazyAjaxInvalid;
    });

    container.querySelectorAll('[data-lazy-ajax-error="true"]').forEach((el) => el.remove());

    container.querySelectorAll('[data-lazy-ajax-hidden-hint="true"]').forEach((hint) => {
        hint.hidden = false;
        delete hint.dataset.lazyAjaxHiddenHint;
    });
}

function clearInputErrors(form) {
    form.querySelectorAll('[data-lazy-ajax-invalid="true"]').forEach((el) => {
        el.removeAttribute('aria-invalid');
        delete el.dataset.lazyAjaxInvalid;
    });

    form.querySelectorAll('[data-lazy-ajax-error="true"]').forEach((el) => el.remove());

    form.querySelectorAll('[data-lazy-ajax-hidden-hint="true"]').forEach((hint) => {
        hint.hidden = false;
        delete hint.dataset.lazyAjaxHiddenHint;
    });
}

function findControlsForErrorKey(form, key) {
    const candidates = [key];

    if (key.includes('.')) {
        const parts = key.split('.');
        const bracket = `${parts[0]}${parts.slice(1).map((p) => `[${p}]`).join('')}`;
        candidates.push(bracket, `${parts[0]}[]`);
    }

    const escapeSelector = (val) => (typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(val) : val.replace(/"/g, '\\"'));

    for (const name of candidates) {
        const matches = Array.from(form.querySelectorAll(`[name="${escapeSelector(name)}"]`));
        if (matches.length > 0) {
            return matches;
        }
    }

    return [];
}

function renderInputErrors(form, errors) {
    if (!errors || typeof errors !== 'object') {
        return false;
    }

    let renderedAny = false;

    Object.entries(errors).forEach(([fieldKey, rawMessages]) => {
        const messages = Array.isArray(rawMessages) ? rawMessages : [rawMessages];
        const firstMessage = messages.map((m) => String(m).trim()).find(Boolean);
        if (!firstMessage) return;

        const controls = findControlsForErrorKey(form, fieldKey);
        if (controls.length === 0) return;

        const container = findFieldContainer(controls[0]);
        clearContainerError(container);

        controls.forEach((ctrl) => {
            ctrl.setAttribute('aria-invalid', 'true');
            ctrl.dataset.lazyAjaxInvalid = 'true';
        });

        container.querySelectorAll(INVALID_TRIGGER_SELECTOR).forEach((trigger) => {
            trigger.setAttribute('aria-invalid', 'true');
            trigger.dataset.lazyAjaxInvalid = 'true';
        });

        container.querySelectorAll('p.text-muted').forEach((hint) => {
            if (!hint.hidden) {
                hint.hidden = true;
                hint.dataset.lazyAjaxHiddenHint = 'true';
            }
        });

        const errorEl = document.createElement('p');
        errorEl.className = 'mt-1.5 text-xs text-danger';
        errorEl.dataset.lazyAjaxError = 'true';
        errorEl.textContent = firstMessage;
        container.appendChild(errorEl);
        renderedAny = true;
    });

    return renderedAny;
}

function hideAjaxErrors(form) {
    clearInputErrors(form);
    const box = form.querySelector('[data-lazy-form-errors]');
    if (box) {
        box.hidden = true;
        const list = box.querySelector('[data-lazy-form-error-list]');
        if (list) list.innerHTML = '';
    }
}

function extractValidationMessages(data, fallbackMessage) {
    const messages = [];
    if (data?.errors && typeof data.errors === 'object') {
        Object.values(data.errors).forEach((fieldErrors) => {
            if (Array.isArray(fieldErrors)) {
                fieldErrors.forEach((msg) => {
                    const text = String(msg).trim();
                    if (text && !messages.includes(text)) {
                        messages.push(text);
                    }
                });
            }
        });
    } else if (fallbackMessage) {
        messages.push(String(fallbackMessage));
    }

    return messages;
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

    const messages = extractValidationMessages(data, fallbackMessage);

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

function showAjaxErrorToast(toastHandle, data, fallbackMessage, toastMode = 'first') {
    if (!toastHandle && !window.LazyToast?.error) {
        return;
    }

    const messages = extractValidationMessages(data, fallbackMessage);

    if (toastMode === 'summary') {
        const title = messages.length > 1
            ? `${messages.length} validation errors`
            : (messages[0] || fallbackMessage || 'Request failed.');

        if (toastHandle) {
            toastHandle.error(title);
        } else {
            window.LazyToast.error(title);
        }
        return;
    }

    const firstMsg = messages[0] || fallbackMessage || 'Request failed.';

    if (toastHandle) {
        toastHandle.error(firstMsg);
    } else {
        window.LazyToast.error(firstMsg);
    }

    if (toastMode === 'each' && messages.length > 1 && window.LazyToast?.error) {
        messages.slice(1).forEach((msg) => {
            window.LazyToast.error(msg);
        });
    }
}

function navigateTo(url) {
    if (!url) return;
    if (window.Livewire?.navigate) {
        window.Livewire.navigate(url);
        return;
    }
    window.location.assign(url);
}

function findActiveSubmitter(form) {
    return form.querySelector('[data-lazy-submitter-active]') || getExternalControls(form, '[data-lazy-submitter-active]')[0] || null;
}

function resetForm(form, silent = false) {
    if (!(form instanceof HTMLFormElement)) {
        return;
    }

    const submitter = findActiveSubmitter(form);
    unlockForm(form);

    if (!silent) {
        emitFormEvent(form, 'reset', submitter);
    }
}

function finishForm(form, options = {}) {
    if (!(form instanceof HTMLFormElement)) {
        return;
    }

    const submitter = findActiveSubmitter(form);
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
    const toastMode = form.dataset.toast || '';
    const useToast = Boolean(toastMode) && Boolean(window.LazyToast?.loading);
    const loadingToast = useToast
        ? window.LazyToast.loading(getEffectiveMethod(form) === 'DELETE' ? 'Deleting...' : 'Saving...')
        : null;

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
            const hasFieldErrors = res.status === 422 && data?.errors && typeof data.errors === 'object';

            renderAjaxErrors(form, data, errorMsg);

            if (toastMode === 'summary' || toastMode === 'first' || toastMode === 'each') {
                showAjaxErrorToast(loadingToast, data, errorMsg, toastMode);
            } else {
                const renderedInputs = hasFieldErrors ? renderInputErrors(form, data.errors) : false;
                if (loadingToast) {
                    if (renderedInputs) {
                        loadingToast.dismiss();
                    } else {
                        showAjaxErrorToast(loadingToast, data, errorMsg, 'first');
                    }
                }
            }

            finishForm(form, {
                status: 'error',
                httpStatus: res.status,
                response: data,
                errors: data?.errors ?? null,
                error: errorMsg,
            });
            return;
        }

        const redirectUrl = data && typeof data === 'object' && typeof data.redirect === 'string' ? data.redirect : null;
        if (loadingToast) {
            if (redirectUrl) {
                loadingToast.dismiss();
            } else {
                const successMsg = (data && typeof data === 'object' && data.message) || 'Saved.';
                loadingToast.success(successMsg);
            }
        }

        finishForm(form, {
            status: 'success',
            httpStatus: res.status,
            response: data,
        });

        if (redirectUrl) {
            navigateTo(redirectUrl);
        }
    } catch (err) {
        const errorMsg = err?.message || 'Network error occurred.';
        renderAjaxErrors(form, null, errorMsg);
        if (loadingToast) {
            showAjaxErrorToast(loadingToast, null, errorMsg, toastMode === 'each' ? 'each' : (toastMode === 'summary' ? 'summary' : 'first'));
        }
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

const clearFieldErrorOnEdit = (target) => {
    if (!(target instanceof Element)) return;
    const form = target.closest('form[data-lazy-form]');
    if (!form) return;
    const container = findFieldContainer(target);
    if (container.querySelector('[data-lazy-ajax-error="true"], [data-lazy-ajax-invalid="true"]')) {
        clearContainerError(container);
    }
};

const offFieldInput = LazyUI.on('input', 'form[data-lazy-form] input, form[data-lazy-form] textarea', (el) => {
    clearFieldErrorOnEdit(el);
});

const offFieldChange = LazyUI.on('change', 'form[data-lazy-form] input, form[data-lazy-form] select, form[data-lazy-form] textarea', (el) => {
    clearFieldErrorOnEdit(el);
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
        offFieldInput?.();
        offFieldChange?.();
        offNavigate?.();
        window.removeEventListener('pageshow', onPageShow);
        document.removeEventListener('livewire:init', registerLivewireHook);
    });
}

const WIDGET_ROOT_SELECTOR = [
    '[data-lazy-select]',
    '[data-lazy-autocomplete]',
    '[data-lazy-number]',
    '[data-lazy-datepicker]',
    '[data-lazy-timepicker]',
    '[data-lazy-colorpicker]',
    '[data-lazy-slider]',
    '[data-lazy-otp]',
    '[data-lazy-tiptap]',
    '[data-lazy-fileupload]',
].join(', ');

function normalizeFieldName(raw) {
    return String(raw || '')
        .replace(/\[\]$/, '')
        .replace(/\[(start|end|min|max)\]$/, '');
}

function resolveFieldData(data, fieldName) {
    if (!data || typeof data !== 'object' || !fieldName) {
        return { found: false, value: undefined };
    }
    if (Object.prototype.hasOwnProperty.call(data, fieldName)) {
        return { found: true, value: data[fieldName] };
    }

    const normalized = normalizeFieldName(fieldName);
    if (Object.prototype.hasOwnProperty.call(data, normalized)) {
        return { found: true, value: data[normalized] };
    }

    if (normalized.includes('[') || normalized.includes('.')) {
        const parts = normalized
            .replace(/\[([^\]]*)\]/g, '.$1')
            .split('.')
            .filter(Boolean);
        let current = data;
        for (const part of parts) {
            if (current === null || current === undefined || typeof current !== 'object' || !Object.prototype.hasOwnProperty.call(current, part)) {
                return { found: false, value: undefined };
            }
            current = current[part];
        }
        return { found: true, value: current };
    }

    return { found: false, value: undefined };
}

function getWidgetFieldName(root) {
    if (root.dataset.name) {
        return root.dataset.name;
    }
    if (root.hasAttribute('data-lazy-number')) {
        return root.querySelector('[data-lazy-number-input]')?.getAttribute('name') || '';
    }
    if (root.hasAttribute('data-lazy-slider')) {
        return root.querySelector('[data-lazy-slider-input]')?.getAttribute('name') || '';
    }
    if (root.hasAttribute('data-lazy-otp')) {
        return root.querySelector('[data-lazy-otp-value]')?.getAttribute('name') || '';
    }
    if (root.hasAttribute('data-lazy-tiptap')) {
        return root.querySelector('input[type="hidden"][name]')?.getAttribute('name') || '';
    }
    return root.querySelector('[name]')?.getAttribute('name') || '';
}

function setWidgetValue(root, value, isClearing = false) {
    const isEmpty = value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

    if (root.hasAttribute('data-lazy-select')) {
        const inst = window.LazySelect?.get(root);
        if (isEmpty) inst?.clear?.();
        else inst?.setValue?.(value);
        return;
    }
    if (root.hasAttribute('data-lazy-autocomplete')) {
        const inst = window.LazyAutocomplete?.get(root);
        if (isEmpty) inst?.clear?.();
        else inst?.setValue?.(value);
        return;
    }
    if (root.hasAttribute('data-lazy-number')) {
        const inst = window.LazyNumberInput?.get(root);
        inst?.setValue?.(isEmpty ? null : value, false);
        return;
    }
    if (root.hasAttribute('data-lazy-datepicker')) {
        const inst = window.LazyDatePicker?.get(root);
        if (isEmpty) inst?.clear?.();
        else inst?.setValue?.(value);
        return;
    }
    if (root.hasAttribute('data-lazy-timepicker')) {
        const inst = window.LazyTimePicker?.get(root);
        if (isEmpty) inst?.clear?.();
        else inst?.setValue?.(value);
        return;
    }
    if (root.hasAttribute('data-lazy-colorpicker')) {
        const inst = window.LazyColorPicker?.get(root);
        if (isEmpty) inst?.clear?.();
        else inst?.setValue?.(value);
        return;
    }
    if (root.hasAttribute('data-lazy-slider')) {
        const inst = window.LazySlider?.get(root);
        if (!isEmpty) inst?.setValue?.(value);
        return;
    }
    if (root.hasAttribute('data-lazy-otp')) {
        const inst = window.LazyOtpInput?.get(root);
        inst?.setValue?.(isEmpty ? '' : String(value), false);
        return;
    }
    if (root.hasAttribute('data-lazy-tiptap')) {
        const inst = window.LazyTiptap?.get(root);
        if (isEmpty) inst?.clear?.();
        else inst?.setContent?.(String(value));
        return;
    }
    if (root.hasAttribute('data-lazy-fileupload') && isClearing) {
        window.LazyFileUpload?.get(root)?.clear?.();
    }
}

function setNativeControlValue(control, value, form) {
    if (control instanceof HTMLInputElement) {
        if (control.type === 'checkbox') {
            const rawName = control.getAttribute('name') || '';
            const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(rawName) : rawName.replace(/"/g, '\\"');
            const group = rawName ? form.querySelectorAll(`input[type="checkbox"][name="${escaped}"]`) : [];
            if (Array.isArray(value) || rawName.endsWith('[]') || group.length > 1) {
                const list = Array.isArray(value) ? value.map(String) : value != null && value !== '' ? [String(value)] : [];
                control.checked = list.includes(String(control.value));
            } else {
                control.checked = Boolean(value) && value !== '0' && value !== 'false';
            }
            return;
        }
        if (control.type === 'radio') {
            control.checked = value !== null && value !== undefined && String(control.value) === String(value);
            return;
        }
        control.value = value ?? '';
        return;
    }

    if (control instanceof HTMLTextAreaElement) {
        control.value = value ?? '';
        return;
    }

    if (control instanceof HTMLSelectElement) {
        if (control.multiple) {
            const list = Array.isArray(value) ? value.map(String) : value != null && value !== '' ? [String(value)] : [];
            Array.from(control.options).forEach((option) => {
                option.selected = list.includes(option.value);
            });
        } else {
            control.value = value ?? '';
        }
    }
}

function setFormAction(form, url) {
    if (typeof url === 'string') {
        form.setAttribute('action', url);
    }
}

function setFormMethod(form, method) {
    const normalized = String(method || 'POST').toUpperCase();
    const htmlMethod = normalized === 'GET' ? 'GET' : 'POST';
    form.setAttribute('method', htmlMethod);

    const existing = form.querySelector('input[name="_method"]');
    if (['PUT', 'PATCH', 'DELETE'].includes(normalized)) {
        if (existing instanceof HTMLInputElement) {
            existing.value = normalized;
        } else {
            const hidden = document.createElement('input');
            hidden.type = 'hidden';
            hidden.name = '_method';
            hidden.value = normalized;
            form.prepend(hidden);
        }
    } else if (existing) {
        existing.remove();
    }
}

function fillFormValues(form, data = {}, clearMissing = false) {
    hideAjaxErrors(form);
    unlockForm(form);

    form.querySelectorAll(WIDGET_ROOT_SELECTOR).forEach((root) => {
        const fieldName = getWidgetFieldName(root);
        if (!fieldName) {
            if (clearMissing && root.hasAttribute('data-lazy-fileupload')) {
                setWidgetValue(root, null, true);
            }
            return;
        }

        const resolved = resolveFieldData(data, fieldName);
        if (resolved.found) {
            setWidgetValue(root, resolved.value, clearMissing);
        } else if (clearMissing) {
            setWidgetValue(root, null, true);
        }
    });

    form.querySelectorAll('input[name], textarea[name], select[name]').forEach((control) => {
        if (control.closest(WIDGET_ROOT_SELECTOR)) {
            return;
        }
        const name = control.getAttribute('name') || '';
        if (
            !name ||
            name === '_token' ||
            name === '_method' ||
            control.hasAttribute('data-lazy-submitter-mirror') ||
            (control instanceof HTMLInputElement && ['file', 'submit', 'button', 'reset'].includes(control.type))
        ) {
            return;
        }

        const resolved = resolveFieldData(data, name);
        if (resolved.found) {
            setNativeControlValue(control, resolved.value, form);
        } else if (clearMissing) {
            setNativeControlValue(control, control instanceof HTMLInputElement && control.type === 'checkbox' ? false : '', form);
        }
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
        setAction(url) {
            setFormAction(form, url);
            return handle;
        },
        setMethod(method) {
            setFormMethod(form, method);
            return handle;
        },
        fill(data = {}) {
            fillFormValues(form, data, false);
            return handle;
        },
        clear(defaults = {}) {
            fillFormValues(form, defaults, true);
            return handle;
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
