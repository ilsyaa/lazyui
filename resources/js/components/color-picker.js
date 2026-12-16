// LazyUI Color Picker Component — Zero-dependency HSV canvas, hue/alpha sliders, hex input & swatches

import { LazyBaseComponent, animate, prefersReducedMotion } from '../core/index.js';

let activeColorPicker = null;

function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
}

function padHex(n) {
    return clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0').toUpperCase();
}

function parseHex(str) {
    if (typeof str !== 'string') return null;
    let hex = str.trim().replace(/^#/, '');
    if (hex.length === 3) {
        hex = hex.split('').map((c) => c + c).join('');
    }
    if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) return null;
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
    return { r, g, b, a };
}

function rgbToHsv(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;

    let h = 0;
    if (d !== 0) {
        if (max === rn) h = ((gn - bn) / d) % 6;
        else if (max === gn) h = (bn - rn) / d + 2;
        else h = (rn - gn) / d + 4;
        h *= 60;
        if (h < 0) h += 360;
    }

    const s = max === 0 ? 0 : (d / max) * 100;
    const v = max * 100;
    return { h, s, v };
}

function hsvToRgb(h, s, v) {
    const sn = clamp(s, 0, 100) / 100;
    const vn = clamp(v, 0, 100) / 100;
    const c = vn * sn;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = vn - c;

    let rn = 0;
    let gn = 0;
    let bn = 0;

    if (h >= 0 && h < 60) [rn, gn, bn] = [c, x, 0];
    else if (h >= 60 && h < 120) [rn, gn, bn] = [x, c, 0];
    else if (h >= 120 && h < 180) [rn, gn, bn] = [0, c, x];
    else if (h >= 180 && h < 240) [rn, gn, bn] = [0, x, c];
    else if (h >= 240 && h < 300) [rn, gn, bn] = [x, 0, c];
    else [rn, gn, bn] = [c, 0, x];

    return {
        r: Math.round((rn + m) * 255),
        g: Math.round((gn + m) * 255),
        b: Math.round((bn + m) * 255),
    };
}

function formatHexFromHsv(h, s, v, a = 1, includeAlpha = false) {
    const { r, g, b } = hsvToRgb(h, s, v);
    const base = `#${padHex(r)}${padHex(g)}${padHex(b)}`;
    if (includeAlpha && a < 0.999) {
        return `${base}${padHex(a * 255)}`;
    }
    return base;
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

class ColorPickerComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.colorpicker';
    static EVENT_PREFIX = 'lazy-colorpicker-';

    constructor(element) {
        super(element);
        this.isOpen = false;
        this.animControl = null;
        this.repositionBound = () => this.positionPanel();

        this.trigger = element.querySelector('[data-lazy-colorpicker-trigger]');
        this.panel = element.querySelector('[data-lazy-colorpicker-panel]');
        this.display = element.querySelector('[data-lazy-colorpicker-display]');
        this.swatchFill = element.querySelector('[data-lazy-colorpicker-swatch-fill]');
        this.hiddenInput = element.querySelector('[data-lazy-colorpicker-input]');
        this.clearBtn = element.querySelector('[data-lazy-colorpicker-clear]');

        this.placeholder = element.dataset.placeholder || 'Select color...';
        this.withAlpha = element.hasAttribute('data-alpha');
        this.clearable = element.hasAttribute('data-clearable');
        this.swatches = parseJsonScript(element, '[data-lazy-colorpicker-swatches]').filter((s) => parseHex(String(s)));

        const initialHex = this.hiddenInput?.value || '';
        const parsed = parseHex(initialHex);
        this.hasValue = Boolean(parsed);
        this.hsv = parsed ? { ...rgbToHsv(parsed.r, parsed.g, parsed.b), a: this.withAlpha ? parsed.a : 1 } : { h: 217, s: 76, v: 96, a: 1 };

        this.refs = null;
        this.syncDisplay();
        this.panel?.addEventListener('click', (e) => e.stopPropagation());
    }

    currentHex() {
        if (!this.hasValue) return '';
        return formatHexFromHsv(this.hsv.h, this.hsv.s, this.hsv.v, this.hsv.a, this.withAlpha);
    }

    syncDisplay() {
        const hex = this.currentHex();
        if (this.display) {
            if (hex) {
                this.display.textContent = hex;
                this.display.classList.remove('text-muted');
                this.display.classList.add('text-primary');
            } else {
                this.display.textContent = this.placeholder;
                this.display.classList.remove('text-primary');
                this.display.classList.add('text-muted');
            }
        }

        if (this.swatchFill) {
            this.swatchFill.style.backgroundColor = hex || 'transparent';
        }

        if (this.clearBtn) {
            this.clearBtn.classList.toggle('hidden', !hex);
        }
    }

    syncHiddenInput(emitEvent = false) {
        const nextVal = this.currentHex();
        if (this.hiddenInput && this.hiddenInput.value !== nextVal) {
            this.hiddenInput.value = nextVal;
            this.hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
            this.hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
        }

        if (emitEvent) {
            this.emit('lazy-colorpicker-change', {
                value: nextVal || null,
                hex: nextVal || null,
                alpha: this.hasValue ? Math.round(this.hsv.a * 100) / 100 : null,
            });
        }
    }

    getValue() {
        return this.currentHex() || null;
    }

    setValue(val) {
        if (!val) {
            this.clear();
            return;
        }
        const parsed = parseHex(String(val));
        if (!parsed) return;
        this.hasValue = true;
        this.hsv = { ...rgbToHsv(parsed.r, parsed.g, parsed.b), a: this.withAlpha ? parsed.a : 1 };
        this.syncDisplay();
        this.syncHiddenInput(true);
        if (this.isOpen) {
            this.syncPanelVisuals();
        }
    }

    clear() {
        if (this.element.hasAttribute('data-disabled')) return;
        this.hasValue = false;
        this.syncDisplay();
        this.syncHiddenInput(true);
        if (this.isOpen) {
            this.syncPanelVisuals();
        }
    }

    buildPanel() {
        if (!this.panel) return;
        this.panel.innerHTML = '';

        const wrap = document.createElement('div');
        wrap.className = 'flex flex-col gap-3';

        // 2D Saturation / Brightness Canvas
        const satBox = document.createElement('div');
        satBox.className = 'relative h-36 w-full cursor-crosshair overflow-hidden rounded-lg border border-black/10 select-none touch-none dark:border-white/10';
        satBox.style.backgroundColor = `hsl(${this.hsv.h}, 100%, 50%)`;

        const satWhite = document.createElement('div');
        satWhite.className = 'pointer-events-none absolute inset-0';
        satWhite.style.background = 'linear-gradient(to right, #fff, transparent)';
        satBox.appendChild(satWhite);

        const satBlack = document.createElement('div');
        satBlack.className = 'pointer-events-none absolute inset-0';
        satBlack.style.background = 'linear-gradient(to top, #000, transparent)';
        satBox.appendChild(satBlack);

        const satThumb = document.createElement('div');
        satThumb.className = 'pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm ring-1 ring-black/25';
        satBox.appendChild(satThumb);

        const updateSatFromPointer = (e) => {
            const rect = satBox.getBoundingClientRect();
            const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
            const y = clamp((e.clientY - rect.top) / rect.height, 0, 1);
            this.hasValue = true;
            this.hsv.s = x * 100;
            this.hsv.v = (1 - y) * 100;
            this.syncDisplay();
            this.syncHiddenInput(true);
            this.syncPanelVisuals();
        };

        satBox.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            satBox.setPointerCapture(e.pointerId);
            updateSatFromPointer(e);
        });
        satBox.addEventListener('pointermove', (e) => {
            if (satBox.hasPointerCapture(e.pointerId)) {
                updateSatFromPointer(e);
            }
        });

        wrap.appendChild(satBox);

        // Hue Slider
        const hueTrack = document.createElement('div');
        hueTrack.className = 'lazy-cp-hue relative h-3 w-full cursor-pointer rounded-full border border-black/10 select-none touch-none dark:border-white/10';

        const hueThumb = document.createElement('div');
        hueThumb.className = 'pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-card shadow-sm ring-1 ring-black/25';
        hueTrack.appendChild(hueThumb);

        const updateHueFromPointer = (e) => {
            const rect = hueTrack.getBoundingClientRect();
            const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
            this.hasValue = true;
            this.hsv.h = x * 360;
            this.syncDisplay();
            this.syncHiddenInput(true);
            this.syncPanelVisuals();
        };

        hueTrack.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            hueTrack.setPointerCapture(e.pointerId);
            updateHueFromPointer(e);
        });
        hueTrack.addEventListener('pointermove', (e) => {
            if (hueTrack.hasPointerCapture(e.pointerId)) {
                updateHueFromPointer(e);
            }
        });

        wrap.appendChild(hueTrack);

        // Alpha Slider (optional)
        let alphaTrack = null;
        let alphaGradient = null;
        let alphaThumb = null;
        if (this.withAlpha) {
            alphaTrack = document.createElement('div');
            alphaTrack.className = 'lazy-cp-checker relative h-3 w-full cursor-pointer overflow-hidden rounded-full border border-black/10 select-none touch-none dark:border-white/10';

            alphaGradient = document.createElement('div');
            alphaGradient.className = 'pointer-events-none absolute inset-0 rounded-full';
            alphaTrack.appendChild(alphaGradient);

            alphaThumb = document.createElement('div');
            alphaThumb.className = 'pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-card shadow-sm ring-1 ring-black/25';
            alphaTrack.appendChild(alphaThumb);

            const updateAlphaFromPointer = (e) => {
                const rect = alphaTrack.getBoundingClientRect();
                const x = clamp((e.clientX - rect.left) / rect.width, 0, 1);
                this.hasValue = true;
                this.hsv.a = x;
                this.syncDisplay();
                this.syncHiddenInput(true);
                this.syncPanelVisuals();
            };

            alphaTrack.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                alphaTrack.setPointerCapture(e.pointerId);
                updateAlphaFromPointer(e);
            });
            alphaTrack.addEventListener('pointermove', (e) => {
                if (alphaTrack.hasPointerCapture(e.pointerId)) {
                    updateAlphaFromPointer(e);
                }
            });

            wrap.appendChild(alphaTrack);
        }

        // Hex Input + EyeDropper row
        const inputRow = document.createElement('div');
        inputRow.className = 'flex items-center gap-1.5';

        const swatchMini = document.createElement('div');
        swatchMini.className = 'lazy-cp-checker relative size-7 shrink-0 overflow-hidden rounded-md border border-black/15 dark:border-white/15';
        const swatchMiniFill = document.createElement('div');
        swatchMiniFill.className = 'absolute inset-0';
        swatchMini.appendChild(swatchMiniFill);
        inputRow.appendChild(swatchMini);

        const hexInput = document.createElement('input');
        hexInput.type = 'text';
        hexInput.spellcheck = false;
        hexInput.autocomplete = 'off';
        hexInput.placeholder = '#3B82F6';
        hexInput.className = 'h-7 min-w-0 flex-1 rounded-md border border-subtle/80 bg-elevated/50 px-2 font-mono text-xs text-primary uppercase focus:border-accent focus:bg-card focus:outline-none';
        hexInput.addEventListener('input', () => {
            const parsed = parseHex(hexInput.value);
            if (parsed) {
                this.hasValue = true;
                this.hsv = { ...rgbToHsv(parsed.r, parsed.g, parsed.b), a: this.withAlpha ? parsed.a : 1 };
                this.syncDisplay();
                this.syncHiddenInput(true);
                this.syncPanelVisuals(true);
            }
        });
        hexInput.addEventListener('blur', () => {
            hexInput.value = this.currentHex();
        });
        inputRow.appendChild(hexInput);

        if ('EyeDropper' in window) {
            const eyeBtn = document.createElement('button');
            eyeBtn.type = 'button';
            eyeBtn.title = 'Pick color from screen';
            eyeBtn.className = 'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-subtle/80 bg-elevated/50 text-muted transition-colors hover:bg-elevated hover:text-primary';
            eyeBtn.innerHTML = `
                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m2 22 1-1h3l9-9" />
                    <path d="M3 21v-3l9-9" />
                    <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
                </svg>
            `;
            eyeBtn.addEventListener('click', async () => {
                try {
                    const dropper = new window.EyeDropper();
                    const res = await dropper.open();
                    if (res?.sRGBHex) {
                        this.setValue(res.sRGBHex);
                    }
                } catch {
                    // User cancelled eyedropper
                }
            });
            inputRow.appendChild(eyeBtn);
        }

        wrap.appendChild(inputRow);

        // Swatches Grid
        const swatchButtons = [];
        if (this.swatches.length > 0) {
            const swatchGrid = document.createElement('div');
            swatchGrid.className = 'grid grid-cols-7 gap-1.5 border-t border-subtle/60 pt-2.5';

            this.swatches.forEach((hex) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.title = String(hex).toUpperCase();
                btn.dataset.swatch = String(hex).toUpperCase();
                btn.className = 'h-6 w-full cursor-pointer rounded-md border border-black/15 transition-transform duration-100 hover:scale-105 focus:outline-none dark:border-white/15';
                btn.style.backgroundColor = String(hex);
                btn.addEventListener('click', () => {
                    this.setValue(String(hex));
                });
                swatchGrid.appendChild(btn);
                swatchButtons.push(btn);
            });

            wrap.appendChild(swatchGrid);
        }

        this.panel.appendChild(wrap);
        this.refs = {
            satBox,
            satThumb,
            hueThumb,
            alphaGradient,
            alphaThumb,
            swatchMiniFill,
            hexInput,
            swatchButtons,
        };

        this.syncPanelVisuals();
    }

    syncPanelVisuals(skipHexInput = false) {
        if (!this.refs) return;
        const { satBox, satThumb, hueThumb, alphaGradient, alphaThumb, swatchMiniFill, hexInput, swatchButtons } = this.refs;

        satBox.style.backgroundColor = `hsl(${this.hsv.h}, 100%, 50%)`;
        satThumb.style.left = `${this.hsv.s}%`;
        satThumb.style.top = `${100 - this.hsv.v}%`;
        hueThumb.style.left = `${(this.hsv.h / 360) * 100}%`;

        const solidHex = formatHexFromHsv(this.hsv.h, this.hsv.s, this.hsv.v, 1, false);
        const displayHex = this.currentHex();

        if (alphaGradient && alphaThumb) {
            alphaGradient.style.background = `linear-gradient(to right, transparent, ${solidHex})`;
            alphaThumb.style.left = `${this.hsv.a * 100}%`;
        }

        swatchMiniFill.style.backgroundColor = displayHex || 'transparent';
        if (!skipHexInput) {
            hexInput.value = displayHex;
        }

        swatchButtons.forEach((btn) => {
            const isActive = displayHex && btn.dataset.swatch === displayHex;
            btn.classList.toggle('ring-2', Boolean(isActive));
            btn.classList.toggle('ring-accent', Boolean(isActive));
            btn.classList.toggle('ring-offset-1', Boolean(isActive));
        });
    }

    positionPanel() {
        if (!this.isOpen || !this.trigger || !this.panel) return;

        const rect = this.trigger.getBoundingClientRect();
        this.panel.style.transform = 'none';
        this.panel.style.top = '0px';
        this.panel.style.left = '0px';

        const origin = this.panel.getBoundingClientRect();
        const panelWidth = this.panel.offsetWidth || 256;
        const panelHeight = this.panel.offsetHeight || 290;
        const spaceBelow = window.innerHeight - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const flipAbove = spaceBelow < Math.min(panelHeight, 240) && spaceAbove > spaceBelow;

        const targetLeft = Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8));
        const targetTop = flipAbove ? Math.max(8, rect.top - panelHeight - 6) : rect.bottom + 6;

        this.panel.style.left = `${targetLeft - origin.left}px`;
        this.panel.style.top = `${targetTop - origin.top}px`;
        this.panel.style.transform = '';
        this.panel.dataset.placement = flipAbove ? 'top' : 'bottom';
    }

    open() {
        if (this.isOpen || this.element.hasAttribute('data-disabled')) return;
        if (activeColorPicker && activeColorPicker !== this) {
            activeColorPicker.close(true);
        }

        this.animControl?.stop?.();
        this.isOpen = true;
        activeColorPicker = this;

        this.element.setAttribute('data-open', 'true');
        this.trigger?.setAttribute('aria-expanded', 'true');
        this.buildPanel();

        if (!prefersReducedMotion()) {
            this.panel.style.opacity = '0';
        }
        this.panel.classList.remove('hidden');
        LazyUI.floating?.promote(this.panel, {
            onClose: (imm) => {
                this.close(imm);
                if (!imm) this.trigger?.focus?.();
            },
        });
        this.positionPanel();

        window.addEventListener('scroll', this.repositionBound, true);
        window.addEventListener('resize', this.repositionBound);

        if (!prefersReducedMotion()) {
            const isTop = this.panel.dataset.placement === 'top';
            const yOffset = isTop ? 6 : -6;
            this.panel.style.transformOrigin = isTop ? 'bottom center' : 'top center';
            this.animControl = animate(
                this.panel,
                { opacity: [0, 1], y: [yOffset, 0], scale: [0.95, 1] },
                { type: 'spring', stiffness: 450, damping: 17, mass: 0.58 },
            );
        }
    }

    close(immediate = false) {
        if (!this.isOpen) return;

        this.isOpen = false;
        if (activeColorPicker === this) activeColorPicker = null;
        LazyUI.floating?.markClosing(this.panel);

        this.element.removeAttribute('data-open');
        this.trigger?.setAttribute('aria-expanded', 'false');
        window.removeEventListener('scroll', this.repositionBound, true);
        window.removeEventListener('resize', this.repositionBound);

        this.animControl?.stop?.();
        const finalize = () => {
            if (this.isOpen) return;
            LazyUI.floating?.demote(this.panel);
            this.panel.classList.add('hidden');
            this.panel.style.opacity = '';
            this.panel.style.transform = '';
            this.panel.style.transformOrigin = '';
        };

        if (immediate || prefersReducedMotion()) {
            finalize();
            return;
        }

        const isTop = this.panel.dataset.placement === 'top';
        const yOffset = isTop ? 4 : -4;
        this.panel.style.transformOrigin = isTop ? 'bottom center' : 'top center';
        this.animControl = animate(
            this.panel,
            { opacity: [1, 0], y: [0, yOffset], scale: [1, 0.98] },
            { duration: 0.11, ease: [0.32, 0.72, 0, 1] },
        );
        this.animControl.then(finalize);
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }
}

function resolveColorPicker(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-colorpicker]') ?? (el.hasAttribute?.('data-lazy-colorpicker') ? el : null);
    return root ? ColorPickerComponent.getOrCreateInstance(root) : null;
}

export const LazyColorPicker = {
    get(target) {
        return resolveColorPicker(target);
    },
    closeAll() {
        activeColorPicker?.close(true);
    },
};

window.LazyColorPicker = LazyColorPicker;

LazyUI.on('click', '[data-lazy-colorpicker-clear]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-colorpicker]');
    if (!root) return;
    ColorPickerComponent.getOrCreateInstance(root).clear();
});

LazyUI.on('click', '[data-lazy-colorpicker-trigger]', (trigger, event) => {
    if (event.target.closest('[data-lazy-colorpicker-clear]')) return;
    const root = trigger.closest('[data-lazy-colorpicker]');
    if (!root) return;
    ColorPickerComponent.getOrCreateInstance(root).toggle();
});

LazyUI.on('click', null, (target, event) => {
    if (!activeColorPicker) return;
    const path = event?.composedPath?.() ?? [];
    if (path.includes(activeColorPicker.element) || (activeColorPicker.panel && path.includes(activeColorPicker.panel))) {
        return;
    }
    if (target instanceof Node && !activeColorPicker.element.contains(target)) {
        activeColorPicker.close();
    }
});

LazyUI.on('keydown', '[data-lazy-colorpicker]', (root, event) => {
    const instance = ColorPickerComponent.getOrCreateInstance(root);
    if (!instance.isOpen && (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown')) {
        if (event.target === instance.trigger) {
            event.preventDefault();
            instance.open();
        }
        return;
    }

    if (instance.isOpen && event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        instance.close();
        instance.trigger?.focus();
    } else if (instance.isOpen && event.key === 'Tab') {
        instance.close(true);
    }
});

LazyUI.onNavigate(() => {
    LazyColorPicker.closeAll();
});

export default ColorPickerComponent;
