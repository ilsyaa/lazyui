// LazyUI Input Interactive Controls (clearable, revealable, copyable)
import { LazyUI } from '../core/index.js';

function syncClearButton(wrapper) {
    if (!wrapper) return;
    const input = wrapper.querySelector('input');
    const clearBtn = wrapper.querySelector('[data-lazy-input-clear]');
    if (!input || !clearBtn) return;

    const hasValue = input.value.length > 0;
    clearBtn.classList.toggle('hidden', !hasValue);
    clearBtn.classList.toggle('inline-flex', hasValue);
}

function syncAllClearableInputs() {
    document.querySelectorAll('[data-lazy-input][data-clearable]').forEach(syncClearButton);
}

LazyUI.on('input', '[data-lazy-input][data-clearable] input', (input) => {
    syncClearButton(input.closest('[data-lazy-input]'));
});

LazyUI.on('change', '[data-lazy-input][data-clearable] input', (input) => {
    syncClearButton(input.closest('[data-lazy-input]'));
});

LazyUI.on('click', '[data-lazy-input-clear]', (button) => {
    const wrapper = button.closest('[data-lazy-input]');
    const input = wrapper?.querySelector('input');
    if (!input) return;

    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    syncClearButton(wrapper);
    input.focus();
});

LazyUI.on('click', '[data-lazy-input-reveal]', (button) => {
    const wrapper = button.closest('[data-lazy-input]');
    const input = wrapper?.querySelector('input');
    if (!input) return;

    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    button.setAttribute('aria-pressed', String(!showing));
    button.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');

    button.querySelector('[data-eye-open]')?.classList.toggle('hidden', !showing);
    button.querySelector('[data-eye-closed]')?.classList.toggle('hidden', showing);
    input.focus();
});

LazyUI.on('click', '[data-lazy-input-copy]', async (button) => {
    const wrapper = button.closest('[data-lazy-input]');
    const input = wrapper?.querySelector('input');
    if (!input) return;

    try {
        await navigator.clipboard.writeText(input.value);
    } catch {
        input.select();
        document.execCommand('copy');
    }

    const copyIcon = button.querySelector('[data-copy-icon]');
    const checkIcon = button.querySelector('[data-check-icon]');
    copyIcon?.classList.add('hidden');
    checkIcon?.classList.remove('hidden');

    clearTimeout(button._copyTimer);
    button._copyTimer = setTimeout(() => {
        copyIcon?.classList.remove('hidden');
        checkIcon?.classList.add('hidden');
    }, 1500);
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncAllClearableInputs);
} else {
    syncAllClearableInputs();
}

document.addEventListener('livewire:navigated', syncAllClearableInputs);
