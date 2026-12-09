import { LazyBaseComponent, LazyUI } from '../core/index.js';

class OtpInputComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.otp-input';
    static EVENT_PREFIX = 'lazy-otp-';

    constructor(element) {
        super(element);
        this.valueInput = element.querySelector('[data-lazy-otp-value]');
        this.length = Math.max(2, Number.parseInt(element.dataset.length || '6', 10) || 6);
        this.type = element.dataset.type === 'alphanumeric' ? 'alphanumeric' : 'numeric';
        this.uppercase = element.dataset.uppercase === 'true';
        this.lastEmitted = this.valueInput?.value ?? '';
    }

    getSlots() {
        return Array.from(this.element.querySelectorAll('[data-lazy-otp-slot]'));
    }

    sanitize(raw) {
        let str = String(raw || '');
        if (this.uppercase && this.type === 'alphanumeric') {
            str = str.toUpperCase();
        }
        return this.type === 'numeric' ? str.replace(/[^0-9]/g, '') : str.replace(/[^0-9a-zA-Z]/g, '');
    }

    getValue() {
        return this.getSlots()
            .map((slot) => slot.value || '')
            .join('');
    }

    sync(emitEvents = true) {
        const value = this.getValue();
        const complete = value.length === this.length;

        if (this.valueInput && this.valueInput.value !== value) {
            this.valueInput.value = value;
            this.valueInput.dispatchEvent(new Event('input', { bubbles: true }));
            this.valueInput.dispatchEvent(new Event('change', { bubbles: true }));
        }

        if (emitEvents && value !== this.lastEmitted) {
            this.lastEmitted = value;
            this.emit('lazy-otp-change', {
                id: this.element.id || null,
                value,
                complete,
            });

            if (complete) {
                this.emit('lazy-otp-complete', {
                    id: this.element.id || null,
                    value,
                });
            }
        }

        return value;
    }

    setValue(raw, emitEvents = true) {
        const clean = this.sanitize(raw).slice(0, this.length);
        const slots = this.getSlots();

        slots.forEach((slot, idx) => {
            slot.value = clean[idx] || '';
        });

        this.sync(emitEvents);
    }

    clear(focusFirst = true) {
        this.getSlots().forEach((slot) => {
            slot.value = '';
        });
        this.sync(true);
        if (focusFirst) {
            this.focus(0);
        }
    }

    focus(index = 0) {
        const slots = this.getSlots();
        const clamped = Math.max(0, Math.min(slots.length - 1, index));
        slots[clamped]?.focus();
        slots[clamped]?.select();
    }

    handleInput(slot) {
        if (slot.readOnly || slot.disabled) return;

        const slots = this.getSlots();
        const idx = slots.indexOf(slot);
        if (idx === -1) return;

        const clean = this.sanitize(slot.value);

        // Handle OS/browser autofill or multi-char input into a single slot
        if (clean.length > 1) {
            const startIdx = clean.length >= this.length ? 0 : idx;
            for (let offset = 0; offset < clean.length && startIdx + offset < slots.length; offset++) {
                slots[startIdx + offset].value = clean[offset];
            }
            const nextIdx = Math.min(slots.length - 1, startIdx + clean.length);
            this.sync(true);
            slots[nextIdx]?.focus();
            slots[nextIdx]?.select();
            return;
        }

        slot.value = clean;
        this.sync(true);

        if (clean.length === 1 && idx < slots.length - 1) {
            slots[idx + 1]?.focus();
            slots[idx + 1]?.select();
        }
    }

    handlePaste(slot, event) {
        if (slot.readOnly || slot.disabled) return;

        const text = event.clipboardData?.getData('text') || '';
        const clean = this.sanitize(text);
        if (!clean) {
            event.preventDefault();
            return;
        }

        event.preventDefault();
        const slots = this.getSlots();
        const idx = slots.indexOf(slot);
        const startIdx = clean.length >= this.length ? 0 : Math.max(0, idx);

        let lastFilled = startIdx;
        for (let offset = 0; offset < clean.length && startIdx + offset < slots.length; offset++) {
            slots[startIdx + offset].value = clean[offset];
            lastFilled = startIdx + offset;
        }

        this.sync(true);
        const focusTarget = Math.min(slots.length - 1, lastFilled + 1 < slots.length && clean.length < this.length ? lastFilled + 1 : lastFilled);
        slots[focusTarget]?.focus();
        slots[focusTarget]?.select();
    }

    handleKeyDown(slot, event) {
        if (slot.readOnly || slot.disabled) return;

        const slots = this.getSlots();
        const idx = slots.indexOf(slot);
        if (idx === -1) return;

        if (event.key === 'Backspace') {
            if (slot.value !== '') {
                slot.value = '';
                this.sync(true);
                event.preventDefault();
                return;
            }
            if (idx > 0) {
                const prev = slots[idx - 1];
                prev.value = '';
                this.sync(true);
                prev.focus();
                prev.select();
                event.preventDefault();
            }
            return;
        }

        if (event.key === 'Delete') {
            if (slot.value !== '') {
                slot.value = '';
                this.sync(true);
                event.preventDefault();
            }
            return;
        }

        if (event.key === 'ArrowLeft') {
            event.preventDefault();
            if (idx > 0) this.focus(idx - 1);
            return;
        }

        if (event.key === 'ArrowRight') {
            event.preventDefault();
            if (idx < slots.length - 1) this.focus(idx + 1);
            return;
        }

        if (event.key === 'Home') {
            event.preventDefault();
            this.focus(0);
            return;
        }

        if (event.key === 'End') {
            event.preventDefault();
            this.focus(slots.length - 1);
        }
    }
}

const offHandlers = [];
const bindOtp = (eventType, selector, handler) => {
    offHandlers.push(LazyUI.on(eventType, selector, handler));
};

bindOtp('focusin', '[data-lazy-otp] [data-lazy-otp-slot]', (slot) => {
    slot.select();
});

bindOtp('input', '[data-lazy-otp] [data-lazy-otp-slot]', (slot) => {
    const root = slot.closest('[data-lazy-otp]');
    if (root) OtpInputComponent.getOrCreateInstance(root).handleInput(slot);
});

bindOtp('paste', '[data-lazy-otp] [data-lazy-otp-slot]', (slot, event) => {
    const root = slot.closest('[data-lazy-otp]');
    if (root) OtpInputComponent.getOrCreateInstance(root).handlePaste(slot, event);
});

bindOtp('keydown', '[data-lazy-otp] [data-lazy-otp-slot]', (slot, event) => {
    const root = slot.closest('[data-lazy-otp]');
    if (root) OtpInputComponent.getOrCreateInstance(root).handleKeyDown(slot, event);
});

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        offHandlers.forEach((off) => off?.());
        offHandlers.length = 0;
    });
}

function resolveOtp(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    const root = el?.closest?.('[data-lazy-otp]') ?? (el?.hasAttribute?.('data-lazy-otp') ? el : null);
    return root ? OtpInputComponent.getOrCreateInstance(root) : null;
}

export const LazyOtpInput = {
    get(target) {
        return resolveOtp(target);
    },
};

window.LazyOtpInput = LazyOtpInput;
