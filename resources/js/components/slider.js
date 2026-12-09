// LazyUI Slider Component — Zero-dependency single & range slider with pointer capture and keyboard support

import { LazyBaseComponent } from '../core/index.js';

function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
}

function stepDecimals(step) {
    const str = String(step);
    const idx = str.indexOf('.');
    return idx === -1 ? 0 : str.length - idx - 1;
}

function parseJsonScript(root, selector) {
    const script = root.querySelector(selector);
    if (!script) return [];
    try {
        const parsed = JSON.parse(script.textContent || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

class SliderComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.slider';
    static EVENT_PREFIX = 'lazy-slider-';

    constructor(element) {
        super(element);
        this.min = parseFloat(element.dataset.min ?? '0') || 0;
        this.max = Math.max(this.min + 0.0001, parseFloat(element.dataset.max ?? '100') || 100);
        this.step = Math.max(0.0001, parseFloat(element.dataset.step ?? '1') || 1);
        this.decimals = stepDecimals(this.step);
        this.prefix = element.dataset.prefix || '';
        this.suffix = element.dataset.suffix || '';
        this.isRange = element.hasAttribute('data-range');

        this.track = element.querySelector('[data-lazy-slider-track]');
        this.fill = element.querySelector('[data-lazy-slider-fill]');
        this.readout = element.querySelector('[data-lazy-slider-readout]');
        this.thumbs = [
            element.querySelector('[data-lazy-slider-thumb="0"]'),
            element.querySelector('[data-lazy-slider-thumb="1"]'),
        ].filter(Boolean);
        this.tips = [
            element.querySelector('[data-lazy-slider-tip="0"]'),
            element.querySelector('[data-lazy-slider-tip="1"]'),
        ];
        this.inputs = [
            element.querySelector('[data-lazy-slider-input="0"]'),
            element.querySelector('[data-lazy-slider-input="1"]'),
        ];

        const initial = parseJsonScript(element, '[data-lazy-slider-initial]').map(Number);
        this.values = this.isRange
            ? [this.snap(initial[0] ?? this.min), this.snap(initial[1] ?? this.max)].sort((a, b) => a - b)
            : [this.snap(initial[0] ?? this.min)];
        this.defaultValues = [...this.values];
        this.activeThumbIndex = null;

        this.bindEvents();
        this.syncUI(false);
    }

    snap(raw) {
        const clamped = clamp(raw, this.min, this.max);
        const steps = Math.round((clamped - this.min) / this.step);
        const snapped = this.min + steps * this.step;
        return clamp(Number(snapped.toFixed(this.decimals)), this.min, this.max);
    }

    toPercent(val) {
        return ((val - this.min) / (this.max - this.min)) * 100;
    }

    formatValue(val) {
        const num = Number.isInteger(val) ? String(val) : String(Number(val.toFixed(this.decimals)));
        return `${this.prefix}${num}${this.suffix}`;
    }

    valueFromPointer(clientX) {
        if (!this.track) return this.min;
        const rect = this.track.getBoundingClientRect();
        if (rect.width <= 0) return this.min;
        const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
        return this.snap(this.min + ratio * (this.max - this.min));
    }

    pickClosestThumb(targetVal) {
        if (!this.isRange) return 0;
        const dist0 = Math.abs(targetVal - this.values[0]);
        const dist1 = Math.abs(targetVal - this.values[1]);
        if (dist0 === dist1) {
            return targetVal >= this.values[1] ? 1 : 0;
        }
        return dist0 < dist1 ? 0 : 1;
    }

    bindEvents() {
        if (!this.track) return;

        this.track.addEventListener('pointerdown', (e) => {
            if (this.element.hasAttribute('data-disabled')) return;
            e.preventDefault();

            const thumbAttr = e.target.closest('[data-lazy-slider-thumb]')?.dataset.lazySliderThumb;
            const targetVal = this.valueFromPointer(e.clientX);
            const idx = thumbAttr !== undefined ? parseInt(thumbAttr, 10) : this.pickClosestThumb(targetVal);

            this.activeThumbIndex = idx;
            this.thumbs[idx]?.setAttribute('data-dragging', 'true');
            this.thumbs[idx]?.focus({ preventScroll: true });
            this.track.setPointerCapture(e.pointerId);

            this.updateThumb(idx, targetVal, true);
        });

        this.track.addEventListener('pointermove', (e) => {
            if (this.activeThumbIndex === null || !this.track.hasPointerCapture(e.pointerId)) return;
            const nextVal = this.valueFromPointer(e.clientX);
            this.updateThumb(this.activeThumbIndex, nextVal, true);
        });

        const endDrag = (e) => {
            if (this.activeThumbIndex === null) return;
            this.thumbs[this.activeThumbIndex]?.removeAttribute('data-dragging');
            if (this.track.hasPointerCapture(e.pointerId)) {
                this.track.releasePointerCapture(e.pointerId);
            }
            this.activeThumbIndex = null;
        };

        this.track.addEventListener('pointerup', endDrag);
        this.track.addEventListener('pointercancel', endDrag);

        this.thumbs.forEach((thumb, idx) => {
            thumb.addEventListener('keydown', (e) => {
                if (this.element.hasAttribute('data-disabled')) return;
                let delta = 0;
                if (e.key === 'ArrowRight' || e.key === 'ArrowUp') delta = this.step;
                else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') delta = -this.step;
                else if (e.key === 'PageUp') delta = this.step * 10;
                else if (e.key === 'PageDown') delta = -this.step * 10;
                else if (e.key === 'Home') {
                    e.preventDefault();
                    this.updateThumb(idx, this.min, true);
                    return;
                } else if (e.key === 'End') {
                    e.preventDefault();
                    this.updateThumb(idx, this.max, true);
                    return;
                } else {
                    return;
                }

                e.preventDefault();
                this.updateThumb(idx, this.values[idx] + delta, true);
            });
        });
    }

    updateThumb(idx, rawVal, emitEvent = true) {
        let next = this.snap(rawVal);
        if (this.isRange) {
            if (idx === 0) {
                next = Math.min(next, this.values[1]);
            } else {
                next = Math.max(next, this.values[0]);
            }
        }

        if (this.values[idx] === next) return;
        this.values[idx] = next;
        this.syncUI(emitEvent);
    }

    syncUI(emitEvent = false) {
        const pct0 = this.toPercent(this.values[0]);
        if (this.thumbs[0]) {
            this.thumbs[0].style.left = `${pct0}%`;
            this.thumbs[0].setAttribute('aria-valuenow', String(this.values[0]));
        }
        if (this.tips[0]) {
            this.tips[0].textContent = this.formatValue(this.values[0]);
        }

        if (this.isRange) {
            const pct1 = this.toPercent(this.values[1]);
            if (this.thumbs[1]) {
                this.thumbs[1].style.left = `${pct1}%`;
                this.thumbs[1].setAttribute('aria-valuenow', String(this.values[1]));
            }
            if (this.tips[1]) {
                this.tips[1].textContent = this.formatValue(this.values[1]);
            }
            if (this.fill) {
                this.fill.style.left = `${pct0}%`;
                this.fill.style.width = `${Math.max(0, pct1 - pct0)}%`;
            }
        } else if (this.fill) {
            this.fill.style.left = '0%';
            this.fill.style.width = `${pct0}%`;
        }

        if (this.readout) {
            this.readout.textContent = this.isRange
                ? `${this.formatValue(this.values[0])} – ${this.formatValue(this.values[1])}`
                : this.formatValue(this.values[0]);
        }

        this.values.forEach((v, idx) => {
            const input = this.inputs[idx];
            const str = String(v);
            if (input && input.value !== str) {
                input.value = str;
                if (emitEvent) {
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        });

        if (emitEvent) {
            this.emit('lazy-slider-change', {
                value: this.getValue(),
                min: this.values[0],
                max: this.isRange ? this.values[1] : this.values[0],
                range: this.isRange,
            });
        }
    }

    getValue() {
        return this.isRange ? { min: this.values[0], max: this.values[1] } : this.values[0];
    }

    setValue(val) {
        if (this.isRange) {
            const v0 = Array.isArray(val) ? val[0] : val?.min;
            const v1 = Array.isArray(val) ? val[1] : val?.max;
            if (v0 === undefined || v1 === undefined) return;
            this.values = [this.snap(Number(v0)), this.snap(Number(v1))].sort((a, b) => a - b);
        } else {
            if (val === undefined || val === null) return;
            this.values = [this.snap(Number(val))];
        }
        this.syncUI(true);
    }

    reset() {
        this.values = [...this.defaultValues];
        this.syncUI(true);
    }
}

function resolveSlider(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-slider]') ?? (el.hasAttribute?.('data-lazy-slider') ? el : null);
    return root ? SliderComponent.getOrCreateInstance(root) : null;
}

export const LazySlider = {
    get(target) {
        return resolveSlider(target);
    },
};

window.LazySlider = LazySlider;

function initAllSliders() {
    document.querySelectorAll('[data-lazy-slider]').forEach((el) => {
        SliderComponent.getOrCreateInstance(el);
    });
}

document.addEventListener('livewire:navigated', initAllSliders);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllSliders);
} else {
    initAllSliders();
}

export default SliderComponent;
