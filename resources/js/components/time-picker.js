// LazyUI Time Picker Component — Zero-dependency interactive time selector

import { LazyBaseComponent, animate, prefersReducedMotion } from '../core/index.js';

let activeTimePicker = null;

function pad2(n) {
    return String(n).padStart(2, '0');
}

function parseTimeString(str) {
    if (typeof str !== 'string') return null;
    const match = str.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
    if (!match) return null;
    return {
        hour: parseInt(match[1], 10),
        minute: parseInt(match[2], 10),
        second: match[3] !== undefined ? parseInt(match[3], 10) : 0,
    };
}

function toSeconds(hour, minute, second = 0) {
    return hour * 3600 + minute * 60 + second;
}

function parseJsonScript(root, selector) {
    const script = root.querySelector(selector);
    if (!script) return null;
    try {
        return JSON.parse(script.textContent || 'null');
    } catch {
        return null;
    }
}

class TimePickerComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.timepicker';
    static EVENT_PREFIX = 'lazy-timepicker-';

    constructor(element) {
        super(element);
        this.isOpen = false;
        this.animControl = null;
        this.repositionBound = () => this.positionPanel();

        this.trigger = element.querySelector('[data-lazy-timepicker-trigger]');
        this.panel = element.querySelector('[data-lazy-timepicker-panel]');
        this.display = element.querySelector('[data-lazy-timepicker-display]');
        this.hiddenInput = element.querySelector('[data-lazy-timepicker-input]');
        this.clearBtn = element.querySelector('[data-lazy-timepicker-clear]');

        this.format = element.dataset.format === '12h' ? '12h' : '24h';
        this.step = Math.max(1, Math.min(60, parseInt(element.dataset.step || '1', 10) || 1));
        this.placeholder = element.dataset.placeholder || 'Select time...';
        this.hasSeconds = element.hasAttribute('data-seconds');
        this.hasPresets = element.hasAttribute('data-presets');
        this.clearable = element.hasAttribute('data-clearable');
        this.customPresets = parseJsonScript(element, '[data-lazy-timepicker-presets]');

        const minParsed = parseTimeString(element.dataset.min || '');
        const maxParsed = parseTimeString(element.dataset.max || '');
        this.minSeconds = minParsed ? toSeconds(minParsed.hour, minParsed.minute, minParsed.second) : null;
        this.maxSeconds = maxParsed ? toSeconds(maxParsed.hour, maxParsed.minute, maxParsed.second) : null;

        this.selected = parseTimeString(this.hiddenInput?.value || '');
        this.syncDisplay();

        this.panel?.addEventListener('click', (e) => e.stopPropagation());
    }

    isTimeDisabled(hour, minute, second = 0) {
        const total = toSeconds(hour, minute, second);
        if (this.minSeconds !== null && total < this.minSeconds) return true;
        if (this.maxSeconds !== null && total > this.maxSeconds) return true;
        return false;
    }

    isHourDisabled(hour24) {
        if (this.minSeconds === null && this.maxSeconds === null) return false;
        const startOfHour = toSeconds(hour24, 0, 0);
        const endOfHour = toSeconds(hour24, 59, 59);
        if (this.minSeconds !== null && endOfHour < this.minSeconds) return true;
        if (this.maxSeconds !== null && startOfHour > this.maxSeconds) return true;
        return false;
    }

    formatIso(time = this.selected) {
        if (!time) return '';
        return this.hasSeconds
            ? `${pad2(time.hour)}:${pad2(time.minute)}:${pad2(time.second)}`
            : `${pad2(time.hour)}:${pad2(time.minute)}`;
    }

    formatDisplay(time = this.selected) {
        if (!time) return '';
        if (this.format === '12h') {
            const period = time.hour >= 12 ? 'PM' : 'AM';
            const h12 = time.hour % 12 || 12;
            return this.hasSeconds
                ? `${pad2(h12)}:${pad2(time.minute)}:${pad2(time.second)} ${period}`
                : `${pad2(h12)}:${pad2(time.minute)} ${period}`;
        }
        return this.formatIso(time);
    }

    syncDisplay() {
        if (!this.display) return;
        const text = this.formatDisplay();
        if (text) {
            this.display.textContent = text;
            this.display.classList.remove('text-muted');
            this.display.classList.add('text-primary');
        } else {
            this.display.textContent = this.placeholder;
            this.display.classList.remove('text-primary');
            this.display.classList.add('text-muted');
        }

        if (this.clearBtn) {
            this.clearBtn.classList.toggle('hidden', !this.selected);
        }
    }

    syncHiddenInput(emitEvent = false) {
        const nextVal = this.formatIso();
        if (this.hiddenInput && this.hiddenInput.value !== nextVal) {
            this.hiddenInput.value = nextVal;
            this.hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
            this.hiddenInput.dispatchEvent(new Event('change', { bubbles: true }));
        }

        if (emitEvent) {
            this.emit('lazy-timepicker-change', {
                value: nextVal || null,
                formatted: this.formatDisplay() || null,
                format: this.format,
            });
        }
    }

    getValue() {
        const iso = this.formatIso();
        return iso || null;
    }

    setValue(val) {
        const parsed = parseTimeString(val || '');
        if (parsed && this.isTimeDisabled(parsed.hour, parsed.minute, parsed.second)) return;
        this.selected = parsed;
        this.syncDisplay();
        this.syncHiddenInput(true);
        if (this.isOpen) {
            this.syncPanelStates();
        }
    }

    clear() {
        if (this.element.hasAttribute('data-disabled')) return;
        this.selected = null;
        this.syncDisplay();
        this.syncHiddenInput(true);
        if (this.isOpen) {
            this.syncPanelStates();
        }
    }

    ensureSelectionBase() {
        if (this.selected) return { ...this.selected };
        const now = new Date();
        const snappedMin = Math.floor(now.getMinutes() / this.step) * this.step;
        return { hour: now.getHours(), minute: snappedMin, second: 0 };
    }

    selectHour(hour24) {
        if (this.isHourDisabled(hour24)) return;
        const base = this.ensureSelectionBase();
        let nextMin = base.minute;
        let nextSec = this.hasSeconds ? base.second : 0;

        if (this.isTimeDisabled(hour24, nextMin, nextSec)) {
            for (let m = 0; m < 60; m += this.step) {
                if (!this.isTimeDisabled(hour24, m, 0)) {
                    nextMin = m;
                    nextSec = 0;
                    break;
                }
            }
        }

        this.selected = { hour: hour24, minute: nextMin, second: nextSec };
        this.syncDisplay();
        this.syncHiddenInput(true);
        this.syncPanelStates();
    }

    selectMinute(minute) {
        const base = this.ensureSelectionBase();
        const sec = this.hasSeconds ? base.second : 0;
        if (this.isTimeDisabled(base.hour, minute, sec)) return;
        this.selected = { hour: base.hour, minute, second: sec };
        this.syncDisplay();
        this.syncHiddenInput(true);
        this.syncPanelStates();
    }

    selectSecond(second) {
        const base = this.ensureSelectionBase();
        if (this.isTimeDisabled(base.hour, base.minute, second)) return;
        this.selected = { hour: base.hour, minute: base.minute, second };
        this.syncDisplay();
        this.syncHiddenInput(true);
        this.syncPanelStates();
    }

    selectPeriod(period) {
        const base = this.ensureSelectionBase();
        const isPm = base.hour >= 12;
        if ((period === 'PM' && isPm) || (period === 'AM' && !isPm)) return;
        const nextHour = period === 'PM' ? (base.hour % 12) + 12 : base.hour % 12;
        if (this.isHourDisabled(nextHour)) return;
        this.selected = { ...base, hour: nextHour };
        this.syncDisplay();
        this.syncHiddenInput(true);
        this.syncPanelStates();
    }

    syncPanelStates() {
        if (!this.panel) return;
        const activeHour = this.selected?.hour ?? null;
        const activeMinute = this.selected?.minute ?? null;
        const activeSecond = this.selected?.second ?? null;
        const activePeriod = activeHour !== null ? (activeHour >= 12 ? 'PM' : 'AM') : 'AM';
        const baseHourForMin = activeHour ?? 0;

        this.panel.querySelectorAll('.lazy-tp-option').forEach((btn) => {
            const type = btn.dataset.tpType;
            let isSelected = false;
            let isDisabled = false;

            if (type === 'hour') {
                let h24 = parseInt(btn.dataset.tpValue, 10);
                if (this.format === '12h' && btn.dataset.tpH12) {
                    const h12 = parseInt(btn.dataset.tpH12, 10);
                    h24 = activePeriod === 'PM' ? (h12 % 12) + 12 : h12 % 12;
                    btn.dataset.tpValue = String(h24);
                }
                isSelected = activeHour !== null && h24 === activeHour;
                isDisabled = this.isHourDisabled(h24);
            } else if (type === 'minute') {
                const m = parseInt(btn.dataset.tpValue, 10);
                isSelected = activeMinute !== null && m === activeMinute;
                isDisabled = activeHour !== null && this.isTimeDisabled(baseHourForMin, m, 0);
            } else if (type === 'second') {
                const s = parseInt(btn.dataset.tpValue, 10);
                isSelected = activeSecond !== null && s === activeSecond;
                isDisabled = activeHour !== null && activeMinute !== null && this.isTimeDisabled(activeHour, activeMinute, s);
            } else if (type === 'period') {
                const p = btn.dataset.tpValue;
                isSelected = activeHour !== null && p === activePeriod;
                const baseH = activeHour !== null ? activeHour % 12 : 0;
                const targetH = p === 'PM' ? baseH + 12 : baseH;
                isDisabled = activeHour !== null && this.isHourDisabled(targetH);
            }

            btn.toggleAttribute('data-selected', isSelected);
            btn.disabled = isDisabled;
            btn.className = isDisabled
                ? 'lazy-tp-option flex h-8 w-full cursor-not-allowed items-center justify-center rounded-lg text-[13px] tabular-nums opacity-35'
                : 'lazy-tp-option flex h-8 w-full cursor-pointer items-center justify-center rounded-lg text-[13px] font-medium tabular-nums text-primary transition-colors duration-100 hover:bg-elevated';
        });

        const currentIso = this.formatIso();
        this.panel.querySelectorAll('.lazy-tp-preset').forEach((btn) => {
            const parsed = parseTimeString(btn.dataset.tpPresetValue || '');
            const disabled = !parsed || this.isTimeDisabled(parsed.hour, parsed.minute, parsed.second);
            const active = !disabled && (currentIso === btn.dataset.tpPresetValue || (parsed && this.selected && parsed.hour === this.selected.hour && parsed.minute === this.selected.minute));
            btn.toggleAttribute('data-active', Boolean(active));
        });

        const resetBtn = this.panel.querySelector('[data-lazy-tp-reset]');
        if (resetBtn) {
            resetBtn.classList.toggle('hidden', !this.selected);
        }
    }

    getPresetItems() {
        if (Array.isArray(this.customPresets) && this.customPresets.length > 0) {
            return this.customPresets
                .map((item) => {
                    if (typeof item === 'string') {
                        return { label: item, value: item };
                    }
                    return { label: String(item.label ?? item.value ?? ''), value: String(item.value ?? '') };
                })
                .filter((item) => parseTimeString(item.value));
        }
        return [
            { label: '08:00', value: '08:00' },
            { label: '09:00', value: '09:00' },
            { label: '12:00', value: '12:00' },
            { label: '15:00', value: '15:00' },
            { label: '17:00', value: '17:00' },
        ];
    }

    renderPanel(scrollToSelected = true) {
        if (!this.panel) return;

        // Preserve scroll positions when re-rendering after click
        const prevScrolls = Array.from(this.panel.querySelectorAll('[data-lazy-tp-col]')).map((el) => el.scrollTop);

        this.panel.innerHTML = '';

        const wrapper = document.createElement('div');
        wrapper.className = 'flex flex-col';

        if (this.hasPresets) {
            const presets = this.getPresetItems();
            if (presets.length > 0) {
                const presetBar = document.createElement('div');
                presetBar.className = 'flex flex-wrap gap-1 border-b border-subtle/60 p-2';
                const currentIso = this.formatIso();

                presets.forEach((item) => {
                    const parsed = parseTimeString(item.value);
                    const disabled = !parsed || this.isTimeDisabled(parsed.hour, parsed.minute, parsed.second);
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.disabled = disabled;
                    btn.dataset.tpPresetValue = item.value;
                    const active = currentIso === item.value || (parsed && this.selected && parsed.hour === this.selected.hour && parsed.minute === this.selected.minute);
                    if (active && !disabled) {
                        btn.dataset.active = 'true';
                    }
                    btn.className = [
                        'lazy-tp-preset rounded-md px-2 py-1 text-xs font-medium tabular-nums transition-colors',
                        disabled
                            ? 'cursor-not-allowed opacity-35 text-muted'
                            : active
                              ? 'cursor-pointer'
                              : 'cursor-pointer bg-elevated/70 text-primary hover:bg-elevated',
                    ].join(' ');
                    btn.textContent = item.label;
                    btn.addEventListener('click', () => {
                        if (!parsed || disabled) return;
                        this.selected = {
                            hour: parsed.hour,
                            minute: parsed.minute,
                            second: this.hasSeconds ? parsed.second : 0,
                        };
                        this.syncDisplay();
                        this.syncHiddenInput(true);
                        this.renderPanel(true);
                    });
                    presetBar.appendChild(btn);
                });

                wrapper.appendChild(presetBar);
            }
        }

        const columnsRow = document.createElement('div');
        columnsRow.className = 'flex divide-x divide-subtle/60';

        const activeHour = this.selected?.hour ?? null;
        const activeMinute = this.selected?.minute ?? null;
        const activeSecond = this.selected?.second ?? null;
        const activePeriod = activeHour !== null ? (activeHour >= 12 ? 'PM' : 'AM') : 'AM';

        const createCol = (title, colType, items, selectedValue, onSelect) => {
            const colWrap = document.createElement('div');
            colWrap.className = 'flex w-18 flex-col';

            const header = document.createElement('div');
            header.className = 'border-b border-subtle/50 py-2 text-center text-xs font-medium text-muted select-none';
            header.textContent = title;
            colWrap.appendChild(header);

            const list = document.createElement('div');
            list.setAttribute('data-lazy-scroll', '');
            list.setAttribute('data-lazy-tp-col', title);
            list.className = 'h-52 space-y-0.5 overflow-y-auto p-1.5';

            let selectedEl = null;
            items.forEach((item) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.disabled = item.disabled;
                btn.dataset.tpType = colType;
                btn.dataset.tpValue = String(item.value);
                if (item.h12 !== undefined) {
                    btn.dataset.tpH12 = String(item.h12);
                }
                const isSelected = selectedValue !== null && item.value === selectedValue;
                if (isSelected) {
                    btn.dataset.selected = 'true';
                    selectedEl = btn;
                }
                btn.className = item.disabled
                    ? 'lazy-tp-option flex h-8 w-full cursor-not-allowed items-center justify-center rounded-lg text-[13px] tabular-nums opacity-35'
                    : 'lazy-tp-option flex h-8 w-full cursor-pointer items-center justify-center rounded-lg text-[13px] font-medium tabular-nums text-primary transition-colors duration-100 hover:bg-elevated';
                btn.textContent = item.label;
                btn.addEventListener('click', () => {
                    const val = colType === 'period' ? btn.dataset.tpValue : parseInt(btn.dataset.tpValue, 10);
                    onSelect(val);
                });
                list.appendChild(btn);
            });

            colWrap.appendChild(list);
            columnsRow.appendChild(colWrap);
            return { list, selectedEl };
        };

        // Hour column
        const hourItems = [];
        if (this.format === '12h') {
            for (let h12 = 1; h12 <= 12; h12++) {
                const h24 = activePeriod === 'PM' ? (h12 % 12) + 12 : h12 % 12;
                hourItems.push({
                    value: h24,
                    h12,
                    label: pad2(h12),
                    disabled: this.isHourDisabled(h24),
                });
            }
        } else {
            for (let h = 0; h < 24; h++) {
                hourItems.push({
                    value: h,
                    label: pad2(h),
                    disabled: this.isHourDisabled(h),
                });
            }
        }
        const hourCol = createCol('Hour', 'hour', hourItems, activeHour, (val) => this.selectHour(val));

        // Minute column
        const minuteItems = [];
        const baseHourForMin = activeHour ?? 0;
        for (let m = 0; m < 60; m += this.step) {
            minuteItems.push({
                value: m,
                label: pad2(m),
                disabled: activeHour !== null && this.isTimeDisabled(baseHourForMin, m, 0),
            });
        }
        const minCol = createCol('Min', 'minute', minuteItems, activeMinute, (val) => this.selectMinute(val));

        // Second column (optional)
        let secCol = null;
        if (this.hasSeconds) {
            const secItems = [];
            for (let s = 0; s < 60; s++) {
                secItems.push({
                    value: s,
                    label: pad2(s),
                    disabled: activeHour !== null && activeMinute !== null && this.isTimeDisabled(activeHour, activeMinute, s),
                });
            }
            secCol = createCol('Sec', 'second', secItems, activeSecond, (val) => this.selectSecond(val));
        }

        // AM/PM column (12h only)
        if (this.format === '12h') {
            const periodItems = ['AM', 'PM'].map((p) => {
                const baseH = activeHour !== null ? activeHour % 12 : 0;
                const targetH = p === 'PM' ? baseH + 12 : baseH;
                return {
                    value: p,
                    label: p,
                    disabled: activeHour !== null && this.isHourDisabled(targetH),
                };
            });
            createCol('AM/PM', 'period', periodItems, activeHour !== null ? activePeriod : null, (val) => this.selectPeriod(val));
        }

        wrapper.appendChild(columnsRow);

        // Footer
        const footer = document.createElement('div');
        footer.className = 'flex items-center justify-between gap-2 border-t border-subtle/60 px-2.5 py-2';

        const nowBtn = document.createElement('button');
        nowBtn.type = 'button';
        nowBtn.className = 'cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-primary transition-colors hover:bg-elevated';
        nowBtn.textContent = 'Now';
        nowBtn.addEventListener('click', () => {
            const now = new Date();
            const h = now.getHours();
            const m = Math.floor(now.getMinutes() / this.step) * this.step;
            const s = this.hasSeconds ? now.getSeconds() : 0;
            if (!this.isTimeDisabled(h, m, s)) {
                this.selected = { hour: h, minute: m, second: s };
                this.syncDisplay();
                this.syncHiddenInput(true);
                this.close();
                this.trigger?.focus();
            }
        });
        footer.appendChild(nowBtn);

        if (this.clearable) {
            const resetBtn = document.createElement('button');
            resetBtn.type = 'button';
            resetBtn.setAttribute('data-lazy-tp-reset', '');
            resetBtn.className = [
                'cursor-pointer rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-elevated hover:text-primary',
                this.selected ? '' : 'hidden',
            ].join(' ');
            resetBtn.textContent = 'Reset';
            resetBtn.addEventListener('click', () => this.clear());
            footer.appendChild(resetBtn);
        }

        wrapper.appendChild(footer);
        this.panel.appendChild(wrapper);

        const cols = [hourCol, minCol, secCol].filter(Boolean);
        LazyUI.scrollbar?.init(this.panel);

        requestAnimationFrame(() => {
            const allLists = Array.from(this.panel.querySelectorAll('[data-lazy-tp-col]'));
            allLists.forEach((listEl, idx) => {
                LazyUI.scrollbar?.refresh(listEl);
                if (!scrollToSelected && prevScrolls[idx] !== undefined) {
                    listEl.scrollTop = prevScrolls[idx];
                }
            });

            if (scrollToSelected) {
                cols.forEach(({ list, selectedEl }) => {
                    if (selectedEl) {
                        list.scrollTop = Math.max(0, selectedEl.offsetTop - list.clientHeight / 2 + selectedEl.clientHeight / 2);
                    }
                });
            }
        });
    }

    positionPanel() {
        if (!this.isOpen || !this.trigger || !this.panel) return;

        const rect = this.trigger.getBoundingClientRect();
        this.panel.style.transform = 'none';
        this.panel.style.top = '0px';
        this.panel.style.left = '0px';

        const origin = this.panel.getBoundingClientRect();
        const panelWidth = this.panel.offsetWidth || 192;
        const panelHeight = this.panel.offsetHeight || 260;
        const spaceBelow = window.innerHeight - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const flipAbove = spaceBelow < Math.min(panelHeight, 220) && spaceAbove > spaceBelow;

        const targetLeft = Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8));
        const targetTop = flipAbove ? Math.max(8, rect.top - panelHeight - 6) : rect.bottom + 6;

        this.panel.style.left = `${targetLeft - origin.left}px`;
        this.panel.style.top = `${targetTop - origin.top}px`;
        this.panel.style.transform = '';
        this.panel.dataset.placement = flipAbove ? 'top' : 'bottom';
    }

    open() {
        if (this.isOpen || this.element.hasAttribute('data-disabled')) return;
        if (activeTimePicker && activeTimePicker !== this) {
            activeTimePicker.close(true);
        }

        this.animControl?.stop?.();
        this.isOpen = true;
        activeTimePicker = this;

        this.element.setAttribute('data-open', 'true');
        this.trigger?.setAttribute('aria-expanded', 'true');
        this.renderPanel(true);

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
        if (activeTimePicker === this) activeTimePicker = null;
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

function resolveTimePicker(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) return null;
    const root = el.closest?.('[data-lazy-timepicker]') ?? (el.hasAttribute?.('data-lazy-timepicker') ? el : null);
    return root ? TimePickerComponent.getOrCreateInstance(root) : null;
}

export const LazyTimePicker = {
    get(target) {
        return resolveTimePicker(target);
    },
    closeAll() {
        activeTimePicker?.close(true);
    },
};

window.LazyTimePicker = LazyTimePicker;

LazyUI.on('click', '[data-lazy-timepicker-clear]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-timepicker]');
    if (!root) return;
    TimePickerComponent.getOrCreateInstance(root).clear();
});

LazyUI.on('click', '[data-lazy-timepicker-trigger]', (trigger, event) => {
    if (event.target.closest('[data-lazy-timepicker-clear]')) return;
    const root = trigger.closest('[data-lazy-timepicker]');
    if (!root) return;
    TimePickerComponent.getOrCreateInstance(root).toggle();
});

LazyUI.on('click', null, (target, event) => {
    if (!activeTimePicker) return;
    const path = event?.composedPath?.() ?? [];
    if (path.includes(activeTimePicker.element) || (activeTimePicker.panel && path.includes(activeTimePicker.panel))) {
        return;
    }
    if (target instanceof Node && !activeTimePicker.element.contains(target)) {
        activeTimePicker.close();
    }
});

LazyUI.on('keydown', '[data-lazy-timepicker]', (root, event) => {
    const instance = TimePickerComponent.getOrCreateInstance(root);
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
    LazyTimePicker.closeAll();
});

export default TimePickerComponent;
