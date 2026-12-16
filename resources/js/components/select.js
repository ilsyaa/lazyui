// LazyUI Select Manager (Basic, Searchable, Multi-Select, Large Dataset & Remote Search)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

let activeSelect = null;

function isSafeImageUrl(url) {
    if (typeof url !== 'string') return false;
    const trimmed = url.trim();
    return (
        trimmed.startsWith('/') ||
        trimmed.startsWith('./') ||
        trimmed.startsWith('../') ||
        trimmed.startsWith('https://') ||
        trimmed.startsWith('http://') ||
        trimmed.startsWith('data:image/')
    );
}

function createSafeSvgNode(svgString) {
    if (typeof svgString !== 'string' || !svgString.includes('<svg')) return null;
    const tpl = document.createElement('template');
    tpl.innerHTML = svgString.trim();
    const svg = tpl.content.querySelector('svg');
    if (!svg) return null;

    svg.querySelectorAll('script, foreignObject').forEach((node) => node.remove());
    svg.querySelectorAll('*').forEach((node) => {
        for (const attr of [...node.attributes]) {
            if (attr.name.toLowerCase().startsWith('on')) {
                node.removeAttribute(attr.name);
            }
        }
    });
    for (const attr of [...svg.attributes]) {
        if (attr.name.toLowerCase().startsWith('on')) {
            svg.removeAttribute(attr.name);
        }
    }
    return svg;
}

function createMediaElement(item, sizeClass = 'size-4') {
    if (item.image && isSafeImageUrl(item.image)) {
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = '';
        img.className = `${sizeClass} shrink-0 rounded-xs object-contain`;
        return img;
    }

    if (item.icon) {
        const svg = createSafeSvgNode(item.icon);
        if (svg) {
            const span = document.createElement('span');
            span.className = `inline-flex ${sizeClass} shrink-0 items-center justify-center text-muted [&>svg]:size-full`;
            span.appendChild(svg);
            return span;
        }
    }

    return null;
}

function createCheckIcon() {
    const span = document.createElement('span');
    span.setAttribute('data-option-check', '');
    span.className = 'inline-flex size-4 shrink-0 items-center justify-center text-primary opacity-0 transition-opacity';
    span.innerHTML =
        '<svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>';
    return span;
}

function createRemoveButton(item) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.tabIndex = -1;
    btn.setAttribute('data-lazy-select-remove', item.value);
    btn.setAttribute('aria-label', `Remove ${item.label}`);
    btn.className =
        'inline-flex size-3.5 shrink-0 items-center justify-center rounded-xs text-muted transition-colors hover:bg-card hover:text-primary';
    btn.innerHTML =
        '<svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>';
    return btn;
}

function parseJsonScript(root, selector) {
    const script = root.querySelector(selector);
    if (!script) return null;
    try {
        return JSON.parse(script.textContent || '[]');
    } catch {
        return null;
    }
}

class SelectComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.select';
    static EVENT_PREFIX = 'lazy-select-';

    constructor(element) {
        super(element);
        this.isOpen = false;
        this.isRendered = false;
        this.highlightedIndex = -1;
        this.searchTimer = null;
        this.abortController = null;
        this.animControl = null;
        this.repositionBound = () => this.positionPanel();

        this.trigger = element.querySelector('[data-lazy-select-trigger]');
        this.panel = element.querySelector('[data-lazy-select-panel]');
        this.list = element.querySelector('[data-lazy-select-list]');
        this.display = element.querySelector('[data-lazy-select-display]');
        this.inputsContainer = element.querySelector('[data-lazy-select-inputs]');
        this.searchInput = element.querySelector('[data-lazy-select-search]');
        this.searchClearBtn = element.querySelector('[data-lazy-select-search-clear]');
        this.loadingIcon = element.querySelector('[data-lazy-select-loading]');
        this.loadingState = element.querySelector('[data-lazy-select-loading-state]');
        this.emptyState = element.querySelector('[data-lazy-select-empty]');
        this.limitNotice = element.querySelector('[data-lazy-select-limit]');
        this.clearBtn = element.querySelector('[data-lazy-select-clear]');

        this.multiple = element.hasAttribute('data-multiple');
        this.searchable = element.hasAttribute('data-searchable');
        this.clearable = element.hasAttribute('data-clearable');
        this.placeholder = element.dataset.placeholder || 'Select an option...';
        this.maxTags = Math.max(1, Number.parseInt(element.dataset.maxTags || '3', 10) || 3);
        this.maxRender = Math.max(10, Number.parseInt(element.dataset.maxRender || '100', 10) || 100);
        this.src = element.dataset.src || null;
        this.name = element.dataset.name || null;

        this.dataOptions = parseJsonScript(element, '[data-lazy-select-options]');
        this.isSlotMode = !this.dataOptions && !this.src;
        this.selected = new Map();

        this.init();
    }

    init() {
        const initialSelected = parseJsonScript(this.element, '[data-lazy-select-selected]') || [];
        initialSelected.forEach((item) => {
            if (item && item.value !== undefined) {
                this.selected.set(String(item.value), {
                    value: String(item.value),
                    label: String(item.label ?? item.value),
                    description: item.description ?? null,
                    icon: item.icon ?? null,
                    image: item.image ?? null,
                });
            }
        });

        if (this.isSlotMode && this.list) {
            let slotDirty = false;
            this.list.querySelectorAll('[data-lazy-select-option]').forEach((optEl) => {
                const item = this.extractOptionFromEl(optEl);
                if (this.selected.has(item.value)) {
                    this.selected.set(item.value, item);
                    slotDirty = true;
                } else if (optEl.getAttribute('data-selected') === 'true') {
                    if (!this.multiple) this.selected.clear();
                    this.selected.set(item.value, item);
                    slotDirty = true;
                }
            });
            if (slotDirty) {
                this.syncDisplay();
                this.syncHiddenInputs(false);
            }
            this.syncSlotOptionStates();
        }
    }

    extractOptionFromEl(el) {
        const iconWrap = el.querySelector('[data-option-icon]');
        return {
            value: String(el.dataset.value ?? ''),
            label: String(el.dataset.label ?? el.textContent?.trim() ?? ''),
            description: el.dataset.description || null,
            image: el.dataset.image || null,
            icon: iconWrap ? iconWrap.innerHTML : null,
            disabled: el.disabled || el.getAttribute('aria-disabled') === 'true',
        };
    }

    buildOptionElement(item) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'option');
        btn.setAttribute('data-lazy-select-option', '');
        btn.dataset.value = item.value;
        btn.dataset.label = item.label;
        if (item.description) btn.dataset.description = item.description;
        if (item.image) btn.dataset.image = item.image;

        const isSelected = this.selected.has(item.value);
        btn.setAttribute('aria-selected', String(isSelected));
        if (item.disabled) {
            btn.disabled = true;
            btn.setAttribute('aria-disabled', 'true');
        }

        btn.className = item.disabled
            ? 'lazy-select-option group flex w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm opacity-45'
            : 'lazy-select-option group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-primary transition-colors duration-100 hover:bg-elevated/75';

        const media = createMediaElement(item, 'size-4');
        if (media) {
            if (item.icon && !item.image) {
                media.setAttribute('data-option-icon', '');
            }
            btn.appendChild(media);
        }

        const textWrap = document.createElement('span');
        textWrap.className = 'min-w-0 flex-1';

        const labelEl = document.createElement('span');
        labelEl.className = 'block truncate text-sm font-normal text-primary';
        labelEl.textContent = item.label;
        textWrap.appendChild(labelEl);

        if (item.description) {
            const descEl = document.createElement('span');
            descEl.className = 'mt-0.5 block truncate text-xs text-muted';
            descEl.textContent = item.description;
            textWrap.appendChild(descEl);
        }

        btn.appendChild(textWrap);
        btn.appendChild(createCheckIcon());

        return btn;
    }

    renderDataOptions(items, totalMatches = items.length) {
        if (!this.list) return;

        // Preserve any floating scrollbar track if already initialized
        const track = this.list.querySelector('.lazy-scroll-track');
        this.list.innerHTML = '';
        if (track) this.list.appendChild(track);

        const fragment = document.createDocumentFragment();
        const slice = items.slice(0, this.maxRender);

        slice.forEach((item) => {
            fragment.appendChild(this.buildOptionElement(item));
        });

        this.list.appendChild(fragment);
        this.isRendered = true;

        if (this.emptyState) {
            this.emptyState.classList.toggle('hidden', slice.length > 0);
        }

        if (this.limitNotice) {
            if (totalMatches > this.maxRender) {
                this.limitNotice.textContent = `Showing ${this.maxRender.toLocaleString()} of ${totalMatches.toLocaleString()} — type to narrow down`;
                this.limitNotice.classList.remove('hidden');
            } else {
                this.limitNotice.classList.add('hidden');
            }
        }

        this.highlightedIndex = -1;
        requestAnimationFrame(() => LazyUI.scrollbar?.refresh(this.list));
    }

    filterOptions(rawQuery = '') {
        const query = rawQuery.trim().toLowerCase();

        if (this.searchClearBtn) {
            const hasQuery = rawQuery.length > 0;
            this.searchClearBtn.classList.toggle('hidden', !hasQuery);
            this.searchClearBtn.classList.toggle('inline-flex', hasQuery);
        }

        this.emit('lazy-select-search', { query: rawQuery });

        if (this.src) {
            this.fetchRemoteOptions(rawQuery.trim());
            return;
        }

        if (this.dataOptions) {
            const matched = query
                ? this.dataOptions.filter(
                      (item) =>
                          item.label.toLowerCase().includes(query) ||
                          (item.description && item.description.toLowerCase().includes(query)) ||
                          item.value.toLowerCase().includes(query),
                  )
                : this.dataOptions;

            this.renderDataOptions(matched, matched.length);
            return;
        }

        // Slot-based filtering
        if (!this.list) return;
        let visibleCount = 0;
        this.list.querySelectorAll('[data-lazy-select-option]').forEach((el) => {
            const label = (el.dataset.label || '').toLowerCase();
            const desc = (el.dataset.description || '').toLowerCase();
            const val = (el.dataset.value || '').toLowerCase();
            const match = !query || label.includes(query) || desc.includes(query) || val.includes(query);
            el.classList.toggle('hidden', !match);
            if (match) visibleCount += 1;
        });

        if (this.emptyState) {
            this.emptyState.classList.toggle('hidden', visibleCount > 0);
        }
        this.highlightedIndex = -1;
        requestAnimationFrame(() => LazyUI.scrollbar?.refresh(this.list));
    }

    setLoadingState(loading) {
        this.loadingIcon?.classList.toggle('hidden', !loading);

        if (!this.loadingState) return;

        if (loading) {
            const hasOptions = Boolean(this.list?.querySelector('[data-lazy-select-option]'));
            if (!hasOptions) {
                this.loadingState.classList.remove('hidden');
                this.loadingState.classList.add('flex');
                this.emptyState?.classList.add('hidden');
                this.limitNotice?.classList.add('hidden');
                this.positionPanel();
            }
        } else {
            this.loadingState.classList.add('hidden');
            this.loadingState.classList.remove('flex');
        }
    }

    fetchRemoteOptions(query, immediate = false) {
        clearTimeout(this.searchTimer);
        this.abortController?.abort();
        const controller = new AbortController();
        this.abortController = controller;

        this.setLoadingState(true);

        const run = async () => {
            try {
                const separator = this.src.includes('?') ? '&' : '?';
                const res = await fetch(`${this.src}${separator}q=${encodeURIComponent(query)}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });

                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const payload = await res.json();
                const list = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];

                const normalized = list.map((item) => ({
                    value: String(item.value ?? item.id ?? ''),
                    label: String(item.label ?? item.name ?? item.value ?? ''),
                    description: item.description ? String(item.description) : null,
                    icon: item.icon ? String(item.icon) : null,
                    image: item.image ? String(item.image) : null,
                    disabled: Boolean(item.disabled),
                }));

                this.setLoadingState(false);
                this.renderDataOptions(normalized, normalized.length);
                this.positionPanel();
            } catch (err) {
                if (err?.name !== 'AbortError') {
                    this.setLoadingState(false);
                    this.renderDataOptions([], 0);
                    this.positionPanel();
                }
            } finally {
                if (this.abortController === controller) {
                    this.setLoadingState(false);
                }
            }
        };

        if (immediate) {
            run();
        } else {
            this.searchTimer = setTimeout(run, 250);
        }
    }

    syncSlotOptionStates() {
        if (!this.list) return;
        this.list.querySelectorAll('[data-lazy-select-option]').forEach((el) => {
            const selected = this.selected.has(String(el.dataset.value ?? ''));
            el.setAttribute('aria-selected', String(selected));
        });
    }

    syncDisplay() {
        if (!this.display) return;
        this.display.innerHTML = '';

        const items = [...this.selected.values()];

        if (this.clearBtn) {
            this.clearBtn.classList.toggle('hidden', items.length === 0);
            this.clearBtn.classList.toggle('inline-flex', items.length > 0);
        }

        if (items.length === 0) {
            const ph = document.createElement('span');
            ph.className = 'truncate text-muted';
            ph.textContent = this.placeholder;
            this.display.appendChild(ph);
            return;
        }

        if (this.multiple) {
            const visible = items.slice(0, this.maxTags);
            visible.forEach((item) => {
                const chip = document.createElement('span');
                chip.className =
                    'lazy-select-chip inline-flex max-w-full items-center gap-1 rounded-md bg-elevated px-1.5 py-0.5 text-xs font-medium text-primary';

                const media = createMediaElement(item, 'size-3.5');
                if (media) chip.appendChild(media);

                const labelSpan = document.createElement('span');
                labelSpan.className = 'truncate';
                labelSpan.textContent = item.label;
                chip.appendChild(labelSpan);

                chip.appendChild(createRemoveButton(item));
                this.display.appendChild(chip);
            });

            if (items.length > this.maxTags) {
                const more = document.createElement('span');
                more.className = 'inline-flex items-center rounded-md bg-elevated/70 px-1.5 py-0.5 text-xs font-medium text-secondary';
                more.textContent = `+${items.length - this.maxTags} more`;
                this.display.appendChild(more);
            }
        } else {
            const current = items[0];
            const wrap = document.createElement('span');
            wrap.className = 'flex min-w-0 items-center gap-2 text-primary';

            const media = createMediaElement(current, 'size-4');
            if (media) wrap.appendChild(media);

            const labelSpan = document.createElement('span');
            labelSpan.className = 'truncate';
            labelSpan.textContent = current.label;
            wrap.appendChild(labelSpan);

            this.display.appendChild(wrap);
        }
    }

    syncHiddenInputs(dispatchEvents = true) {
        if (!this.inputsContainer) return;
        const values = [...this.selected.keys()];

        if (this.multiple) {
            this.inputsContainer.innerHTML = '';
            values.forEach((val) => {
                const input = document.createElement('input');
                input.type = 'hidden';
                if (this.name) input.name = this.name;
                input.value = val;
                this.inputsContainer.appendChild(input);
            });
            if (dispatchEvents) {
                this.element.dispatchEvent(new Event('change', { bubbles: true }));
            }
        } else {
            let input = this.inputsContainer.querySelector('input[type="hidden"]');
            if (!input) {
                input = document.createElement('input');
                input.type = 'hidden';
                if (this.name) input.name = this.name;
                this.inputsContainer.appendChild(input);
            }
            const nextVal = values[0] ?? '';
            if (input.value !== nextVal) {
                input.value = nextVal;
                if (dispatchEvents) {
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                }
            }
        }

        if (dispatchEvents) {
            this.emit('lazy-select-change', {
                value: this.multiple ? values : (values[0] ?? null),
                items: [...this.selected.values()],
            });
        }
    }

    selectOption(item) {
        if (!item || item.disabled) return;

        if (this.multiple) {
            if (this.selected.has(item.value)) {
                this.selected.delete(item.value);
            } else {
                this.selected.set(item.value, item);
            }
            this.syncDisplay();
            this.syncHiddenInputs(true);
            this.syncSlotOptionStates();
            if (this.isOpen) {
                requestAnimationFrame(() => this.positionPanel());
            }
        } else {
            this.selected.clear();
            this.selected.set(item.value, item);
            this.syncDisplay();
            this.syncHiddenInputs(true);
            this.syncSlotOptionStates();
            this.close();
            this.trigger?.focus();
        }
    }

    removeValue(value) {
        if (!this.selected.has(value)) return;
        this.selected.delete(value);
        this.syncDisplay();
        this.syncHiddenInputs(true);
        this.syncSlotOptionStates();
        if (this.isOpen) {
            requestAnimationFrame(() => this.positionPanel());
        }
    }

    clear() {
        if (this.selected.size === 0) return;
        this.selected.clear();
        this.syncDisplay();
        this.syncHiddenInputs(true);
        this.syncSlotOptionStates();
        if (this.isOpen) {
            requestAnimationFrame(() => this.positionPanel());
        }
    }

    positionPanel() {
        if (!this.isOpen || !this.trigger || !this.panel) return;

        const rect = this.trigger.getBoundingClientRect();
        this.panel.style.transform = 'none';
        this.panel.style.width = `${rect.width}px`;
        this.panel.style.top = '0px';
        this.panel.style.left = '0px';
        this.panel.style.bottom = 'auto';

        const origin = this.panel.getBoundingClientRect();
        const panelHeight = Math.min(this.panel.scrollHeight || 260, 320);
        const spaceBelow = window.innerHeight - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const flipAbove = spaceBelow < Math.min(panelHeight, 200) && spaceAbove > spaceBelow;

        const targetLeft = Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8));
        const targetTop = flipAbove ? Math.max(8, rect.top - panelHeight - 6) : rect.bottom + 6;

        this.panel.style.left = `${targetLeft - origin.left}px`;
        this.panel.style.top = `${targetTop - origin.top}px`;
        this.panel.style.transform = '';
        this.panel.dataset.placement = flipAbove ? 'top' : 'bottom';
    }

    getVisibleOptions() {
        if (!this.list) return [];
        return [...this.list.querySelectorAll('[data-lazy-select-option]:not(.hidden)')].filter(
            (el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true',
        );
    }

    setHighlight(index) {
        const opts = this.getVisibleOptions();
        opts.forEach((el) => el.removeAttribute('data-highlighted'));

        if (opts.length === 0) {
            this.highlightedIndex = -1;
            return;
        }

        const clamped = ((index % opts.length) + opts.length) % opts.length;
        this.highlightedIndex = clamped;
        const target = opts[clamped];
        target.setAttribute('data-highlighted', 'true');
        target.scrollIntoView({ block: 'nearest' });
    }

    open() {
        if (this.isOpen || this.element.hasAttribute('data-disabled')) return;
        if (activeSelect && activeSelect !== this) {
            activeSelect.close(true);
        }

        this.animControl?.stop?.();
        this.isOpen = true;
        activeSelect = this;

        this.element.setAttribute('data-open', 'true');
        this.trigger?.setAttribute('aria-expanded', 'true');

        if (this.searchInput) {
            this.searchInput.value = '';
        }
        if (this.searchClearBtn) {
            this.searchClearBtn.classList.add('hidden');
            this.searchClearBtn.classList.remove('inline-flex');
        }

        if (this.src && !this.isRendered) {
            this.fetchRemoteOptions('', true);
        } else if (this.dataOptions) {
            this.renderDataOptions(this.dataOptions, this.dataOptions.length);
        } else {
            this.filterOptions('');
            this.syncSlotOptionStates();
        }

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

        LazyUI.scrollbar?.init(this.panel);
        requestAnimationFrame(() => LazyUI.scrollbar?.refresh(this.list));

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

        if (this.searchInput) {
            requestAnimationFrame(() => this.searchInput.focus({ preventScroll: true }));
        }
    }

    close(immediate = false) {
        if (!this.isOpen) return;

        this.isOpen = false;
        if (activeSelect === this) activeSelect = null;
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
            this.highlightedIndex = -1;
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

    setOptions(options = []) {
        this.dataOptions = options.map((opt) => ({
            value: String(opt.value ?? opt.id ?? ''),
            label: String(opt.label ?? opt.name ?? opt.value ?? ''),
            description: opt.description ? String(opt.description) : null,
            icon: opt.icon ? String(opt.icon) : null,
            image: opt.image ? String(opt.image) : null,
            disabled: Boolean(opt.disabled),
        }));
        this.isSlotMode = false;
        this.isRendered = false;
        if (this.isOpen) {
            this.renderDataOptions(this.dataOptions, this.dataOptions.length);
        }
    }

    setValue(val) {
        this.selected.clear();
        const vals = this.multiple ? (Array.isArray(val) ? val : val ? [val] : []) : val ? [val] : [];
        vals.forEach((v) => {
            const strVal = typeof v === 'object' && v !== null ? String(v.value) : String(v);
            const fromData = this.dataOptions?.find((o) => o.value === strVal);
            if (typeof v === 'object' && v !== null) {
                this.selected.set(strVal, {
                    value: strVal,
                    label: String(v.label ?? fromData?.label ?? strVal),
                    description: v.description ?? fromData?.description ?? null,
                    icon: v.icon ?? fromData?.icon ?? null,
                    image: v.image ?? fromData?.image ?? null,
                });
            } else if (fromData) {
                this.selected.set(strVal, fromData);
            } else {
                const slotEl = this.list?.querySelector(`[data-lazy-select-option][data-value="${CSS.escape(strVal)}"]`);
                this.selected.set(
                    strVal,
                    slotEl ? this.extractOptionFromEl(slotEl) : { value: strVal, label: strVal, description: null, icon: null, image: null },
                );
            }
        });
        this.syncDisplay();
        this.syncHiddenInputs(true);
        this.syncSlotOptionStates();
    }

    getValue() {
        const keys = [...this.selected.keys()];
        return this.multiple ? keys : (keys[0] ?? null);
    }
}

function resolveSelect(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    const root = el?.closest?.('[data-lazy-select]') ?? (el?.hasAttribute?.('data-lazy-select') ? el : null);
    return root ? SelectComponent.getOrCreateInstance(root) : null;
}

export const LazySelect = {
    get(target) {
        return resolveSelect(target);
    },
    closeAll() {
        activeSelect?.close(true);
    },
};

window.LazySelect = LazySelect;

// Initialize existing selects (especially slot-based `selected` sync)
function initAllSelects() {
    document.querySelectorAll('[data-lazy-select]').forEach((el) => {
        SelectComponent.getOrCreateInstance(el);
    });
}

// Delegated event handlers via LazyUI.on
LazyUI.on('click', '[data-lazy-select-remove]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-select]');
    if (!root) return;
    SelectComponent.getOrCreateInstance(root).removeValue(btn.getAttribute('data-lazy-select-remove'));
});

LazyUI.on('click', '[data-lazy-select-clear]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-select]');
    if (!root) return;
    SelectComponent.getOrCreateInstance(root).clear();
});

LazyUI.on('click', '[data-lazy-select-trigger]', (trigger, event) => {
    if (event.target.closest('[data-lazy-select-remove], [data-lazy-select-clear]')) return;
    const root = trigger.closest('[data-lazy-select]');
    if (!root) return;
    SelectComponent.getOrCreateInstance(root).toggle();
});

LazyUI.on('click', '[data-lazy-select-option]', (optEl) => {
    const root = optEl.closest('[data-lazy-select]');
    if (!root) return;
    const instance = SelectComponent.getOrCreateInstance(root);
    const val = String(optEl.dataset.value ?? '');
    const fromData = instance.dataOptions?.find((o) => o.value === val);
    const item = fromData ?? instance.extractOptionFromEl(optEl);
    instance.selectOption(item);
});

LazyUI.on('input', '[data-lazy-select-search]', (input) => {
    const root = input.closest('[data-lazy-select]');
    if (!root) return;
    SelectComponent.getOrCreateInstance(root).filterOptions(input.value);
});

LazyUI.on('click', '[data-lazy-select-search-clear]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-select]');
    if (!root) return;
    const instance = SelectComponent.getOrCreateInstance(root);
    if (instance.searchInput) {
        instance.searchInput.value = '';
        instance.searchInput.focus({ preventScroll: true });
    }
    instance.filterOptions('');
});

// Close when clicking outside
LazyUI.on('click', null, (target) => {
    if (!activeSelect) return;
    if (target instanceof Node && !activeSelect.element.contains(target)) {
        activeSelect.close();
    }
});

// Keyboard navigation
LazyUI.on('keydown', '[data-lazy-select]', (root, event) => {
    const instance = SelectComponent.getOrCreateInstance(root);

    if (!instance.isOpen) {
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (event.target === instance.trigger) {
                event.preventDefault();
                instance.open();
            }
        } else if (event.key === 'Backspace' && instance.multiple && event.target === instance.trigger) {
            const keys = [...instance.selected.keys()];
            if (keys.length > 0) {
                event.preventDefault();
                instance.removeValue(keys.at(-1));
            }
        }
        return;
    }

    if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        instance.close();
        instance.trigger?.focus();
    } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        instance.setHighlight(instance.highlightedIndex + 1);
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        instance.setHighlight(instance.highlightedIndex <= 0 ? -1 : instance.highlightedIndex - 1);
    } else if (event.key === 'Enter') {
        const opts = instance.getVisibleOptions();
        const highlighted = opts[instance.highlightedIndex];
        if (highlighted) {
            event.preventDefault();
            highlighted.click();
        }
    } else if (event.key === 'Tab') {
        instance.close(true);
    }
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllSelects);
} else {
    initAllSelects();
}

document.addEventListener('livewire:navigated', initAllSelects);

LazyUI.onNavigate(() => {
    LazySelect.closeAll();
});
