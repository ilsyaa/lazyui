// LazyUI Number Input (Precision Math, Hold-to-Repeat, Keyboard & Wheel, LazyNumberInput.get(id))
import { LazyBaseComponent, LazyUI } from '../core/index.js';

function parseNum(raw) {
    if (raw === null || raw === undefined) return null;
    const str = String(raw).trim();
    if (str === '' || str === '-' || str === '.' || str === '-.') return null;
    const num = Number(str);
    return Number.isFinite(num) ? num : null;
}

class NumberInputComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.number-input';
    static EVENT_PREFIX = 'lazy-number-';

    constructor(element) {
        super(element);
        this.input = element.querySelector('[data-lazy-number-input]');
        this.incBtn = element.querySelector('[data-lazy-number-inc]');
        this.decBtn = element.querySelector('[data-lazy-number-dec]');

        this.step = Math.abs(parseNum(element.dataset.step) ?? 1) || 1;
        this.precision = Math.max(0, Number.parseInt(element.dataset.precision || '0', 10) || 0);
        this.min = parseNum(element.dataset.min);
        this.max = parseNum(element.dataset.max);
        this.clampOnBlur = element.dataset.clampOnBlur !== 'false';
        this.allowEmpty = element.dataset.allowEmpty !== 'false';
        this.wheelEnabled = element.dataset.wheel === 'true';
        this.scale = 10 ** this.precision;

        this._holdDelay = null;
        this._holdInterval = null;
        this._lastEmitted = this.getValue();

        this._syncButtons();
    }

    isLocked() {
        return (
            this.element.dataset.disabled === 'true' ||
            this.element.dataset.readonly === 'true' ||
            Boolean(this.input?.disabled || this.input?.readOnly)
        );
    }

    _round(num) {
        if (num === null || !Number.isFinite(num)) return null;
        return Math.round((num + Number.EPSILON) * this.scale) / this.scale;
    }

    _clamp(num) {
        if (num === null) return null;
        let next = this._round(num);
        if (this.min !== null && next < this.min) next = this.min;
        if (this.max !== null && next > this.max) next = this.max;
        return this._round(next);
    }

    _format(num) {
        if (num === null) return '';
        return this.precision > 0 ? num.toFixed(this.precision) : String(Math.round(num));
    }

    _syncButtons() {
        const val = this.getValue();
        const locked = this.isLocked();

        if (this.decBtn) {
            this.decBtn.disabled = locked || (this.min !== null && val !== null && val <= this.min);
        }
        if (this.incBtn) {
            this.incBtn.disabled = locked || (this.max !== null && val !== null && val >= this.max);
        }
        if (this.input) {
            if (val === null) {
                this.input.removeAttribute('aria-valuenow');
            } else {
                this.input.setAttribute('aria-valuenow', String(val));
            }
        }
    }

    _emitChange(value) {
        if (this._lastEmitted === value) return;
        this._lastEmitted = value;

        if (this.input) {
            this.input.dispatchEvent(new Event('input', { bubbles: true }));
            this.input.dispatchEvent(new Event('change', { bubbles: true }));
        }

        this.emit('lazy-number-change', {
            id: this.input?.id || this.element.id || null,
            value,
        });
    }

    getValue() {
        const parsed = parseNum(this.input?.value);
        return parsed === null ? null : this._round(parsed);
    }

    setValue(value, emitEvents = true) {
        const parsed = parseNum(value);
        let next = parsed;

        if (parsed === null) {
            next = this.allowEmpty ? null : this._clamp(this.min ?? 0);
        } else {
            next = this._clamp(parsed);
        }

        if (this.input) {
            this.input.value = this._format(next);
        }

        this._syncButtons();
        if (emitEvents) {
            this._emitChange(next);
        } else {
            this._lastEmitted = next;
        }
        return this;
    }

    clear() {
        return this.setValue(null, true);
    }

    stepBy(deltaSteps = 1) {
        if (this.isLocked()) return this;
        const current = this.getValue();
        const delta = deltaSteps * this.step;

        let next;
        if (current === null) {
            if (deltaSteps > 0) {
                next = this.min !== null ? this.min : delta;
            } else {
                next = this.max !== null ? this.max : delta;
            }
        } else {
            next = Math.round(current * this.scale + delta * this.scale) / this.scale;
        }

        return this.setValue(next, true);
    }

    stepUp(multiplier = 1) {
        return this.stepBy(Math.abs(multiplier));
    }

    stepDown(multiplier = 1) {
        return this.stepBy(-Math.abs(multiplier));
    }

    startHold(direction) {
        this.stopHold();
        if (this.isLocked()) return;

        this.stepBy(direction);
        this._holdDelay = setTimeout(() => {
            this._holdInterval = setInterval(() => {
                if (this.isLocked()) {
                    this.stopHold();
                    return;
                }
                const btn = direction > 0 ? this.incBtn : this.decBtn;
                if (btn?.disabled) {
                    this.stopHold();
                    return;
                }
                this.stepBy(direction);
            }, 65);
        }, 400);
    }

    stopHold() {
        if (this._holdDelay) {
            clearTimeout(this._holdDelay);
            this._holdDelay = null;
        }
        if (this._holdInterval) {
            clearInterval(this._holdInterval);
            this._holdInterval = null;
        }
    }

    handleInput() {
        if (!this.input) return;
        const raw = this.input.value;
        const allowNeg = this.min === null || this.min < 0;
        const allowDecimal = this.precision > 0;

        let cleaned = raw.replace(allowDecimal ? /[^0-9.-]/g : /[^0-9-]/g, '');
        if (!allowNeg) {
            cleaned = cleaned.replace(/-/g, '');
        } else if (cleaned.indexOf('-') > 0 || (cleaned.match(/-/g) || []).length > 1) {
            const leadingMinus = cleaned.startsWith('-') ? '-' : '';
            cleaned = leadingMinus + cleaned.replace(/-/g, '');
        }

        if (allowDecimal) {
            const firstDot = cleaned.indexOf('.');
            if (firstDot !== -1) {
                cleaned = cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
            }
        }

        if (cleaned !== raw) {
            this.input.value = cleaned;
        }

        this._syncButtons();
        const val = this.getValue();
        this._lastEmitted = val;
        this.emit('lazy-number-change', {
            id: this.input?.id || this.element.id || null,
            value: val,
        });
    }

    handleBlur() {
        if (!this.input) return;
        const current = this.getValue();
        if (current === null) {
            if (!this.allowEmpty) {
                this.setValue(this.min ?? 0, true);
            } else {
                this.input.value = '';
                this._syncButtons();
            }
            return;
        }

        const next = this.clampOnBlur ? this._clamp(current) : this._round(current);
        this.input.value = this._format(next);
        this._syncButtons();
        this._emitChange(next);
    }

    dispose() {
        this.stopHold();
        super.dispose();
    }
}

function resolveNumberInput(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-number]') ?? (el.hasAttribute?.('data-lazy-number') ? el : null);
    return root ? NumberInputComponent.getOrCreateInstance(root) : null;
}

export const LazyNumberInput = {
    get(target) {
        return resolveNumberInput(target);
    },
};

window.LazyNumberInput = LazyNumberInput;

function initAllNumberInputs() {
    document.querySelectorAll('[data-lazy-number]').forEach((el) => {
        NumberInputComponent.getOrCreateInstance(el);
    });
}

LazyUI.on('pointerdown', '[data-lazy-number-inc]', (btn, event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const root = btn.closest('[data-lazy-number]');
    if (!root) return;
    event.preventDefault();
    NumberInputComponent.getOrCreateInstance(root).startHold(1);
});

LazyUI.on('pointerdown', '[data-lazy-number-dec]', (btn, event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const root = btn.closest('[data-lazy-number]');
    if (!root) return;
    event.preventDefault();
    NumberInputComponent.getOrCreateInstance(root).startHold(-1);
});

const stopAllHolds = () => {
    document.querySelectorAll('[data-lazy-number]').forEach((el) => {
        NumberInputComponent.getInstance(el)?.stopHold();
    });
};

document.addEventListener('pointerup', stopAllHolds);
document.addEventListener('pointercancel', stopAllHolds);

LazyUI.on('input', '[data-lazy-number-input]', (input) => {
    const root = input.closest('[data-lazy-number]');
    if (root) NumberInputComponent.getOrCreateInstance(root).handleInput();
});

document.addEventListener('focusout', (event) => {
    if (!(event.target instanceof Element)) return;
    const input = event.target.closest('[data-lazy-number-input]');
    if (!input) return;
    const root = input.closest('[data-lazy-number]');
    if (root) NumberInputComponent.getOrCreateInstance(root).handleBlur();
});

LazyUI.on('keydown', '[data-lazy-number-input]', (input, event) => {
    const root = input.closest('[data-lazy-number]');
    if (!root) return;
    const instance = NumberInputComponent.getOrCreateInstance(root);
    if (instance.isLocked()) return;

    const mult = event.shiftKey ? 10 : 1;

    if (event.key === 'ArrowUp') {
        event.preventDefault();
        instance.stepUp(mult);
    } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        instance.stepDown(mult);
    } else if (event.key === 'PageUp') {
        event.preventDefault();
        instance.stepUp(10);
    } else if (event.key === 'PageDown') {
        event.preventDefault();
        instance.stepDown(10);
    } else if (event.key === 'Home' && instance.min !== null) {
        event.preventDefault();
        instance.setValue(instance.min, true);
    } else if (event.key === 'End' && instance.max !== null) {
        event.preventDefault();
        instance.setValue(instance.max, true);
    }
});

document.addEventListener(
    'wheel',
    (event) => {
        if (!(event.target instanceof Element)) return;
        const input = event.target.closest('[data-lazy-number-input]');
        if (!input || document.activeElement !== input) return;
        const root = input.closest('[data-lazy-number]');
        if (!root) return;
        const instance = NumberInputComponent.getOrCreateInstance(root);
        if (!instance.wheelEnabled || instance.isLocked()) return;

        event.preventDefault();
        if (event.deltaY < 0) {
            instance.stepUp(event.shiftKey ? 10 : 1);
        } else if (event.deltaY > 0) {
            instance.stepDown(event.shiftKey ? 10 : 1);
        }
    },
    { passive: false },
);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllNumberInputs);
} else {
    initAllNumberInputs();
}

document.addEventListener('livewire:navigated', initAllNumberInputs);
LazyUI.onNavigate(stopAllHolds);
