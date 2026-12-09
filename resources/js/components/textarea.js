// LazyUI Textarea Interactive Controls (auto-resize, char count, clearable, copyable)
import { LazyUI } from '../core/index.js';

function syncAutoResize(wrapper) {
    if (!wrapper?.hasAttribute('data-auto-resize')) return;
    const textarea = wrapper.querySelector('textarea');
    if (!textarea) return;

    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
}

function syncCharCount(wrapper) {
    if (!wrapper?.hasAttribute('data-show-count')) return;
    const textarea = wrapper.querySelector('textarea');
    const counter = wrapper.querySelector('[data-lazy-textarea-count]');
    if (!textarea || !counter) return;

    const max = textarea.getAttribute('maxlength');
    const len = textarea.value.length;
    counter.textContent = max ? `${len} / ${max}` : `${len}`;
}

function syncClearButton(wrapper) {
    if (!wrapper?.hasAttribute('data-clearable')) return;
    const textarea = wrapper.querySelector('textarea');
    const clearBtn = wrapper.querySelector('[data-lazy-textarea-clear]');
    if (!textarea || !clearBtn) return;

    const hasValue = textarea.value.length > 0;
    clearBtn.classList.toggle('hidden', !hasValue);
    clearBtn.classList.toggle('inline-flex', hasValue);
}

function syncTextarea(wrapper) {
    syncAutoResize(wrapper);
    syncCharCount(wrapper);
    syncClearButton(wrapper);
}

function syncAllTextareas() {
    document.querySelectorAll('[data-lazy-textarea]').forEach(syncTextarea);
}

LazyUI.on('input', '[data-lazy-textarea] textarea', (textarea) => {
    syncTextarea(textarea.closest('[data-lazy-textarea]'));
});

LazyUI.on('change', '[data-lazy-textarea] textarea', (textarea) => {
    syncTextarea(textarea.closest('[data-lazy-textarea]'));
});

LazyUI.on('click', '[data-lazy-textarea-clear]', (button) => {
    const wrapper = button.closest('[data-lazy-textarea]');
    const textarea = wrapper?.querySelector('textarea');
    if (!textarea) return;

    textarea.value = '';
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.dispatchEvent(new Event('change', { bubbles: true }));
    syncTextarea(wrapper);
    textarea.focus();
});

LazyUI.on('click', '[data-lazy-textarea-copy]', async (button) => {
    const wrapper = button.closest('[data-lazy-textarea]');
    const textarea = wrapper?.querySelector('textarea');
    if (!textarea) return;

    try {
        await navigator.clipboard.writeText(textarea.value);
    } catch {
        textarea.select();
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
    document.addEventListener('DOMContentLoaded', syncAllTextareas);
} else {
    syncAllTextareas();
}

document.addEventListener('livewire:navigated', syncAllTextareas);
