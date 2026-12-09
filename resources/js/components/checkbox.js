// LazyUI Checkbox Helper (indeterminate state & optional Select-All group sync)
import { LazyUI } from '../core/index.js';

function resolveChildInputs(selector) {
    if (!selector) return [];
    const inputs = [];
    document.querySelectorAll(selector).forEach((el) => {
        if (el instanceof HTMLInputElement && el.type === 'checkbox') {
            inputs.push(el);
        } else {
            const inner = el.querySelector('.lazy-checkbox-input');
            if (inner instanceof HTMLInputElement) {
                inputs.push(inner);
            }
        }
    });
    return inputs;
}

function syncIndeterminateStates() {
    document.querySelectorAll('.lazy-checkbox-input[data-indeterminate="true"]').forEach((input) => {
        input.indeterminate = true;
    });
}

function syncSelectAllParent(parent) {
    const selector = parent.getAttribute('data-lazy-checkbox-all');
    const children = resolveChildInputs(selector).filter((el) => !el.disabled);
    if (children.length === 0) return;

    const checkedCount = children.filter((el) => el.checked).length;
    parent.checked = checkedCount === children.length;
    parent.indeterminate = checkedCount > 0 && checkedCount < children.length;
}

let syncingGroup = false;

LazyUI.on('change', '[data-lazy-checkbox-all]', (parent) => {
    const selector = parent.getAttribute('data-lazy-checkbox-all');
    const children = resolveChildInputs(selector);
    if (children.length === 0) return;

    syncingGroup = true;
    parent.indeterminate = false;
    children.forEach((child) => {
        if (!child.disabled && child.checked !== parent.checked) {
            child.checked = parent.checked;
            child.dispatchEvent(new Event('change', { bubbles: true }));
        }
    });
    syncingGroup = false;
});

LazyUI.on('change', '.lazy-checkbox-input:not([data-lazy-checkbox-all])', () => {
    if (syncingGroup) return;
    document.querySelectorAll('[data-lazy-checkbox-all]').forEach(syncSelectAllParent);
});

function initCheckboxes() {
    syncIndeterminateStates();
    document.querySelectorAll('[data-lazy-checkbox-all]').forEach(syncSelectAllParent);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCheckboxes);
} else {
    initCheckboxes();
}

document.addEventListener('livewire:navigated', initCheckboxes);
