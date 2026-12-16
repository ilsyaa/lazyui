// LazyUI Autocomplete Manager (Free-Text, Strict, Multiple Tags with Separator, Large Dataset & Remote Search)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

let activeAutocomplete = null;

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

function renderHighlightedText(container, text, query, enableHighlight) {
    container.textContent = '';
    if (!enableHighlight || !query) {
        container.textContent = text;
        return;
    }

    const lowerText = text.toLowerCase();
    const lowerQuery = query.toLowerCase();
    let cursor = 0;

    while (cursor < text.length) {
        const idx = lowerText.indexOf(lowerQuery, cursor);
        if (idx === -1) {
            container.appendChild(document.createTextNode(text.slice(cursor)));
            break;
        }
        if (idx > cursor) {
            container.appendChild(document.createTextNode(text.slice(cursor, idx)));
        }
        const mark = document.createElement('mark');
        mark.className = 'lazy-autocomplete-match';
        mark.textContent = text.slice(idx, idx + query.length);
        container.appendChild(mark);
        cursor = idx + query.length;
    }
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
    btn.setAttribute('data-lazy-autocomplete-remove', item.value);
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

class AutocompleteComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.autocomplete';
    static EVENT_PREFIX = 'lazy-autocomplete-';

    constructor(element) {
        super(element);
        this.isOpen = false;
        this.highlightedIndex = -1;
        this.searchTimer = null;
        this.abortController = null;
        this.animControl = null;
        this.repositionBound = () => this.positionPanel();

        this.box = element.querySelector('[data-lazy-autocomplete-box]');
        this.input = element.querySelector('[data-lazy-autocomplete-input]');
        this.panel = element.querySelector('[data-lazy-autocomplete-panel]');
        this.list = element.querySelector('[data-lazy-autocomplete-list]');
        this.chipsContainer = element.querySelector('[data-lazy-autocomplete-chips]');
        this.inputsContainer = element.querySelector('[data-lazy-autocomplete-inputs]');
        this.loadingIcon = element.querySelector('[data-lazy-autocomplete-loading]');
        this.loadingState = element.querySelector('[data-lazy-autocomplete-loading-state]');
        this.emptyState = element.querySelector('[data-lazy-autocomplete-empty]');
        this.limitNotice = element.querySelector('[data-lazy-autocomplete-limit]');
        this.clearBtn = element.querySelector('[data-lazy-autocomplete-clear]');

        this.minChars = Math.max(0, Number.parseInt(element.dataset.minChars || '0', 10) || 0);
        this.maxRender = Math.max(10, Number.parseInt(element.dataset.maxRender || '80', 10) || 80);
        this.openOnFocus = element.hasAttribute('data-open-on-focus');
        this.strict = element.hasAttribute('data-strict');
        this.multiple = element.hasAttribute('data-multiple');
        this.separator = element.dataset.separator || null;
        this.allowCustom = element.hasAttribute('data-allow-custom') && !this.strict;
        this.highlight = element.hasAttribute('data-highlight');
        this.clearable = element.hasAttribute('data-clearable');
        this.src = element.dataset.src || null;
        this.name = element.dataset.name || null;

        this.dataOptions = parseJsonScript(element, '[data-lazy-autocomplete-options]');
        this.isSlotMode = !this.dataOptions && !this.src;
        this.selected = new Map();
        this.lastValidValue = this.input?.value || '';

        this.init();
    }

    init() {
        if (this.multiple) {
            const initialSelected = parseJsonScript(this.element, '[data-lazy-autocomplete-selected]') || [];
            initialSelected.forEach((item) => {
                if (item && item.value !== undefined) {
                    this.selected.set(String(item.value), {
                        value: String(item.value),
                        label: String(item.label ?? item.value),
                        icon: item.icon ?? null,
                        image: item.image ?? null,
                    });
                }
            });
        }
        this.syncClearButton();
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

    findMatchingOption(token) {
        const needle = token.trim().toLowerCase();
        if (!needle) return null;

        if (this.dataOptions) {
            return (
                this.dataOptions.find(
                    (o) => !o.disabled && (o.value.toLowerCase() === needle || o.label.toLowerCase() === needle),
                ) || null
            );
        }

        if (this.isSlotMode && this.list) {
            const opts = [...this.list.querySelectorAll('[data-lazy-autocomplete-option]')];
            for (const el of opts) {
                const item = this.extractOptionFromEl(el);
                if (!item.disabled && (item.value.toLowerCase() === needle || item.label.toLowerCase() === needle)) {
                    return item;
                }
            }
        }

        return null;
    }

    buildOptionElement(item, query = '') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'option');
        btn.setAttribute('data-lazy-autocomplete-option', '');
        btn.dataset.value = item.value;
        btn.dataset.label = item.label;
        if (item.description) btn.dataset.description = item.description;
        if (item.image) btn.dataset.image = item.image;

        const isSelected = this.multiple ? this.selected.has(item.value) : this.input?.value === item.label;
        btn.setAttribute('aria-selected', String(isSelected));
        if (item.disabled) {
            btn.disabled = true;
            btn.setAttribute('aria-disabled', 'true');
        }

        btn.className = item.disabled
            ? 'lazy-autocomplete-option group flex w-full cursor-not-allowed items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm opacity-45'
            : 'lazy-autocomplete-option group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-primary transition-colors duration-100 hover:bg-elevated/75';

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
        labelEl.setAttribute('data-option-label', '');
        labelEl.className = 'block truncate text-sm font-normal text-primary';
        renderHighlightedText(labelEl, item.label, query, this.highlight);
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

    renderDataOptions(items, totalMatches = items.length, query = '') {
        if (!this.list) return;

        const track = this.list.querySelector('.lazy-scroll-track');
        this.list.innerHTML = '';
        if (track) this.list.appendChild(track);

        const fragment = document.createDocumentFragment();
        const slice = items.slice(0, this.maxRender);

        slice.forEach((item) => {
            fragment.appendChild(this.buildOptionElement(item, query));
        });

        this.list.appendChild(fragment);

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
        const query = rawQuery.trim();
        const lower = query.toLowerCase();

        this.emit('lazy-autocomplete-search', { query });

        if (this.src) {
            this.fetchRemoteOptions(query);
            return;
        }

        if (this.dataOptions) {
            const matched = lower
                ? this.dataOptions.filter(
                      (item) =>
                          item.label.toLowerCase().includes(lower) ||
                          (item.description && item.description.toLowerCase().includes(lower)) ||
                          item.value.toLowerCase().includes(lower),
                  )
                : this.dataOptions;

            this.renderDataOptions(matched, matched.length, query);
            return;
        }

        if (!this.list) return;
        let visibleCount = 0;
        this.list.querySelectorAll('[data-lazy-autocomplete-option]').forEach((el) => {
            const label = el.dataset.label || '';
            const desc = (el.dataset.description || '').toLowerCase();
            const val = (el.dataset.value || '').toLowerCase();
            const match = !lower || label.toLowerCase().includes(lower) || desc.includes(lower) || val.includes(lower);
            el.classList.toggle('hidden', !match);
            if (match) {
                visibleCount += 1;
                const labelEl = el.querySelector('[data-option-label]');
                if (labelEl) {
                    renderHighlightedText(labelEl, label, query, this.highlight);
                }
            }
        });

        if (this.emptyState) {
            this.emptyState.classList.toggle('hidden', visibleCount > 0);
        }
        this.syncSlotOptionStates();
        this.highlightedIndex = -1;
        requestAnimationFrame(() => LazyUI.scrollbar?.refresh(this.list));
    }

    setLoadingState(loading) {
        this.loadingIcon?.classList.toggle('hidden', !loading);

        if (!this.loadingState) return;

        if (loading) {
            const hasOptions = Boolean(this.list?.querySelector('[data-lazy-autocomplete-option]'));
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
                this.renderDataOptions(normalized, normalized.length, query);
                this.positionPanel();
            } catch (err) {
                if (err?.name !== 'AbortError') {
                    this.setLoadingState(false);
                    this.renderDataOptions([], 0, query);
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
        this.list.querySelectorAll('[data-lazy-autocomplete-option]').forEach((el) => {
            const val = String(el.dataset.value ?? '');
            const label = String(el.dataset.label ?? '');
            const isSelected = this.multiple ? this.selected.has(val) : this.input?.value === label;
            el.setAttribute('aria-selected', String(isSelected));
        });
    }

    syncClearButton() {
        if (!this.clearBtn) return;
        const hasContent = this.multiple
            ? this.selected.size > 0 || (this.input?.value.length ?? 0) > 0
            : (this.input?.value.length ?? 0) > 0;

        this.clearBtn.classList.toggle('hidden', !hasContent);
        this.clearBtn.classList.toggle('inline-flex', hasContent);
    }

    syncChips() {
        if (!this.multiple || !this.chipsContainer) return;
        this.chipsContainer.innerHTML = '';

        const isLocked = this.element.hasAttribute('data-disabled') || this.input?.readOnly;

        this.selected.forEach((item) => {
            const chip = document.createElement('span');
            chip.className =
                'lazy-autocomplete-chip inline-flex max-w-full items-center gap-1 rounded-md bg-elevated px-1.5 py-0.5 text-xs font-medium text-primary';

            const media = createMediaElement(item, 'size-3.5');
            if (media) chip.appendChild(media);

            const labelSpan = document.createElement('span');
            labelSpan.className = 'truncate';
            labelSpan.textContent = item.label;
            chip.appendChild(labelSpan);

            if (!isLocked) {
                chip.appendChild(createRemoveButton(item));
            }

            this.chipsContainer.appendChild(chip);
        });

        if (this.input) {
            this.input.placeholder = this.selected.size > 0 ? '' : this.input.dataset.placeholder || '';
        }

        this.syncClearButton();
    }

    syncHiddenInputs(dispatchEvents = true) {
        if (!this.multiple || !this.inputsContainer) return;
        const values = [...this.selected.keys()];
        this.inputsContainer.innerHTML = '';

        values.forEach((val) => {
            const hidden = document.createElement('input');
            hidden.type = 'hidden';
            if (this.name) hidden.name = this.name;
            hidden.value = val;
            this.inputsContainer.appendChild(hidden);
        });

        if (dispatchEvents) {
            this.element.dispatchEvent(new Event('change', { bubbles: true }));
            this.emit('lazy-autocomplete-change', {
                value: values,
                items: [...this.selected.values()],
            });
        }
    }

    commitToken(rawToken) {
        const token = rawToken.trim();
        if (!token) return false;

        const matched = this.findMatchingOption(token);
        if (matched) {
            if (!this.selected.has(matched.value)) {
                this.selected.set(matched.value, matched);
                return true;
            }
            return false;
        }

        if (this.allowCustom) {
            if (!this.selected.has(token)) {
                this.selected.set(token, { value: token, label: token, icon: null, image: null });
                return true;
            }
        }

        return false;
    }

    handleInputValue() {
        if (!this.input) return;

        if (this.multiple && this.separator && this.input.value.includes(this.separator)) {
            const parts = this.input.value.split(this.separator);
            const remainder = parts.pop() ?? '';
            let changed = false;

            parts.forEach((part) => {
                if (this.commitToken(part)) {
                    changed = true;
                }
            });

            this.input.value = remainder.trimStart();

            if (changed) {
                this.syncChips();
                this.syncHiddenInputs(true);
                this.syncSlotOptionStates();
                if (this.isOpen) {
                    requestAnimationFrame(() => this.positionPanel());
                }
            }
        }

        this.syncClearButton();

        const query = this.input.value;
        if (query.trim().length >= this.minChars) {
            if (!this.isOpen) {
                this.open();
            } else {
                this.filterOptions(query);
            }
        } else if (this.isOpen) {
            this.close();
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
            if (this.input) {
                this.input.value = '';
            }
            this.syncChips();
            this.syncHiddenInputs(true);
            this.syncSlotOptionStates();
            this.filterOptions('');
            this.input?.focus();
            if (this.isOpen) {
                requestAnimationFrame(() => this.positionPanel());
            }
        } else {
            if (this.input) {
                this.input.value = item.label;
                this.lastValidValue = item.label;
                this.input.dispatchEvent(new Event('input', { bubbles: true }));
                this.input.dispatchEvent(new Event('change', { bubbles: true }));
            }
            this.syncClearButton();
            this.emit('lazy-autocomplete-change', { value: item.value, item });
            this.close();
            this.input?.focus();
        }
    }

    removeValue(value) {
        if (!this.selected.has(value)) return;
        this.selected.delete(value);
        this.syncChips();
        this.syncHiddenInputs(true);
        this.syncSlotOptionStates();
        if (this.isOpen) {
            requestAnimationFrame(() => this.positionPanel());
        }
    }

    clear() {
        if (this.multiple) {
            this.selected.clear();
            if (this.input) this.input.value = '';
            this.syncChips();
            this.syncHiddenInputs(true);
            this.syncSlotOptionStates();
        } else if (this.input) {
            this.input.value = '';
            this.lastValidValue = '';
            this.input.dispatchEvent(new Event('input', { bubbles: true }));
            this.input.dispatchEvent(new Event('change', { bubbles: true }));
            this.emit('lazy-autocomplete-change', { value: null, item: null });
        }
        this.syncClearButton();
        this.input?.focus();
        if (this.isOpen) {
            this.filterOptions('');
        }
    }

    enforceStrictOnBlur() {
        if (!this.strict || !this.input) return;

        if (this.multiple) {
            if (this.input.value.trim() !== '') {
                const matched = this.findMatchingOption(this.input.value);
                if (matched && !this.selected.has(matched.value)) {
                    this.selected.set(matched.value, matched);
                    this.syncChips();
                    this.syncHiddenInputs(true);
                }
                this.input.value = '';
                this.syncClearButton();
            }
            return;
        }

        const current = this.input.value.trim();
        if (!current) {
            this.lastValidValue = '';
            return;
        }

        const matched = this.findMatchingOption(current);
        if (matched) {
            this.input.value = matched.label;
            this.lastValidValue = matched.label;
        } else {
            this.input.value = this.lastValidValue;
        }
        this.syncClearButton();
    }

    positionPanel() {
        if (!this.isOpen || !this.box || !this.panel) return;

        const rect = this.box.getBoundingClientRect();
        this.panel.style.transform = 'none';
        this.panel.style.width = `${rect.width}px`;
        this.panel.style.top = '0px';
        this.panel.style.left = '0px';
        this.panel.style.bottom = 'auto';

        const origin = this.panel.getBoundingClientRect();
        const panelHeight = Math.min(this.panel.scrollHeight || 240, 280);
        const spaceBelow = window.innerHeight - rect.bottom - 12;
        const spaceAbove = rect.top - 12;
        const flipAbove = spaceBelow < Math.min(panelHeight, 180) && spaceAbove > spaceBelow;

        const targetLeft = Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8));
        const targetTop = flipAbove ? Math.max(8, rect.top - panelHeight - 6) : rect.bottom + 6;

        this.panel.style.left = `${targetLeft - origin.left}px`;
        this.panel.style.top = `${targetTop - origin.top}px`;
        this.panel.style.transform = '';
        this.panel.dataset.placement = flipAbove ? 'top' : 'bottom';
    }

    getVisibleOptions() {
        if (!this.list) return [];
        return [...this.list.querySelectorAll('[data-lazy-autocomplete-option]:not(.hidden)')].filter(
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
        if (this.isOpen || this.element.hasAttribute('data-disabled') || this.input?.readOnly) return;
        if (activeAutocomplete && activeAutocomplete !== this) {
            activeAutocomplete.close(true);
        }

        this.animControl?.stop?.();
        this.isOpen = true;
        activeAutocomplete = this;

        this.element.setAttribute('data-open', 'true');
        this.input?.setAttribute('aria-expanded', 'true');

        this.filterOptions(this.input?.value || '');

        if (!prefersReducedMotion()) {
            this.panel.style.opacity = '0';
        }
        this.panel.classList.remove('hidden');
        LazyUI.floating?.promote(this.panel, {
            onClose: (imm) => {
                this.close(imm);
                if (!imm) this.input?.focus?.();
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
    }

    close(immediate = false) {
        if (!this.isOpen) return;

        this.isOpen = false;
        if (activeAutocomplete === this) activeAutocomplete = null;
        LazyUI.floating?.markClosing(this.panel);

        this.element.removeAttribute('data-open');
        this.input?.setAttribute('aria-expanded', 'false');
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
        if (this.isOpen) {
            this.filterOptions(this.input?.value || '');
        }
    }

    getValue() {
        return this.multiple ? [...this.selected.keys()] : (this.input?.value ?? '');
    }

    setValue(val) {
        if (this.multiple) {
            this.selected.clear();
            const vals = Array.isArray(val) ? val : val ? [val] : [];
            vals.forEach((v) => {
                if (typeof v === 'object' && v !== null && v.value !== undefined) {
                    this.selected.set(String(v.value), {
                        value: String(v.value),
                        label: String(v.label ?? v.value),
                        icon: v.icon ?? null,
                        image: v.image ?? null,
                    });
                } else {
                    const matched = this.findMatchingOption(String(v));
                    if (matched) {
                        this.selected.set(matched.value, matched);
                    } else {
                        this.selected.set(String(v), { value: String(v), label: String(v), icon: null, image: null });
                    }
                }
            });
            this.syncChips();
            this.syncHiddenInputs(true);
            this.syncSlotOptionStates();
        } else if (this.input) {
            this.input.value = String(val ?? '');
            this.lastValidValue = this.input.value;
            this.syncClearButton();
        }
    }
}

function resolveAutocomplete(target) {
    if (!target) return null;
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    const root =
        el?.closest?.('[data-lazy-autocomplete]') ??
        (el?.hasAttribute?.('data-lazy-autocomplete') ? el : null);
    return root ? AutocompleteComponent.getOrCreateInstance(root) : null;
}

export const LazyAutocomplete = {
    get(target) {
        return resolveAutocomplete(target);
    },
    closeAll() {
        activeAutocomplete?.close(true);
    },
};

window.LazyAutocomplete = LazyAutocomplete;

function initAllAutocompletes() {
    document.querySelectorAll('[data-lazy-autocomplete]').forEach((el) => {
        AutocompleteComponent.getOrCreateInstance(el);
    });
}

// Click box -> focus input
LazyUI.on('click', '[data-lazy-autocomplete-box]', (box, event) => {
    if (event.target.closest('button')) return;
    const input = box.querySelector('[data-lazy-autocomplete-input]');
    input?.focus();
});

LazyUI.on('click', '[data-lazy-autocomplete-remove]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-autocomplete]');
    if (!root) return;
    AutocompleteComponent.getOrCreateInstance(root).removeValue(btn.getAttribute('data-lazy-autocomplete-remove'));
});

LazyUI.on('click', '[data-lazy-autocomplete-clear]', (btn, event) => {
    event.stopPropagation();
    const root = btn.closest('[data-lazy-autocomplete]');
    if (!root) return;
    AutocompleteComponent.getOrCreateInstance(root).clear();
});

// Prevent mousedown on option from blurring input before click fires
LazyUI.on('mousedown', '[data-lazy-autocomplete-option]', (_opt, event) => {
    event.preventDefault();
});

LazyUI.on('click', '[data-lazy-autocomplete-option]', (optEl) => {
    const root = optEl.closest('[data-lazy-autocomplete]');
    if (!root) return;
    const instance = AutocompleteComponent.getOrCreateInstance(root);
    const val = String(optEl.dataset.value ?? '');
    const fromData = instance.dataOptions?.find((o) => o.value === val);
    const item = fromData ?? instance.extractOptionFromEl(optEl);
    instance.selectOption(item);
});

LazyUI.on('input', '[data-lazy-autocomplete-input]', (input) => {
    const root = input.closest('[data-lazy-autocomplete]');
    if (!root) return;
    AutocompleteComponent.getOrCreateInstance(root).handleInputValue();
});

// Focusin / Focusout (non-bubbling focus/blur handled via focusin/focusout)
document.addEventListener('focusin', (event) => {
    if (!(event.target instanceof Element)) return;
    const input = event.target.closest('[data-lazy-autocomplete-input]');
    if (!input) return;
    const root = input.closest('[data-lazy-autocomplete]');
    if (!root) return;

    const instance = AutocompleteComponent.getOrCreateInstance(root);
    if (instance.openOnFocus && input.value.trim().length >= instance.minChars) {
        instance.open();
    }
});

document.addEventListener('focusout', (event) => {
    if (!(event.target instanceof Element)) return;
    const root = event.target.closest('[data-lazy-autocomplete]');
    if (!root) return;

    const related = event.relatedTarget;
    if (related instanceof Node && root.contains(related)) return;

    const instance = AutocompleteComponent.getOrCreateInstance(root);
    instance.enforceStrictOnBlur();
    instance.close();
});

// Close when clicking outside
LazyUI.on('click', null, (target) => {
    if (!activeAutocomplete) return;
    if (target instanceof Node && !activeAutocomplete.element.contains(target)) {
        activeAutocomplete.enforceStrictOnBlur();
        activeAutocomplete.close();
    }
});

// Keyboard navigation & Enter / Backspace chip handling
LazyUI.on('keydown', '[data-lazy-autocomplete-input]', (input, event) => {
    const root = input.closest('[data-lazy-autocomplete]');
    if (!root) return;
    const instance = AutocompleteComponent.getOrCreateInstance(root);

    if (event.key === 'Backspace' && instance.multiple && input.value === '') {
        const keys = [...instance.selected.keys()];
        if (keys.length > 0) {
            event.preventDefault();
            instance.removeValue(keys.at(-1));
        }
        return;
    }

    if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (!instance.isOpen) {
            instance.open();
        } else {
            instance.setHighlight(instance.highlightedIndex + 1);
        }
        return;
    }

    if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (instance.isOpen) {
            instance.setHighlight(instance.highlightedIndex <= 0 ? -1 : instance.highlightedIndex - 1);
        }
        return;
    }

    if (event.key === 'Enter') {
        if (instance.isOpen) {
            const opts = instance.getVisibleOptions();
            const highlighted = opts[instance.highlightedIndex];
            if (highlighted) {
                event.preventDefault();
                highlighted.click();
                return;
            }
        }

        if (instance.multiple && input.value.trim() !== '') {
            event.preventDefault();
            if (instance.commitToken(input.value)) {
                input.value = '';
                instance.syncChips();
                instance.syncHiddenInputs(true);
                instance.syncSlotOptionStates();
                instance.filterOptions('');
                if (instance.isOpen) {
                    requestAnimationFrame(() => instance.positionPanel());
                }
            }
        }
        return;
    }

    if (event.key === 'Escape' && instance.isOpen) {
        event.preventDefault();
        event.stopPropagation();
        instance.close();
    }
});

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllAutocompletes);
} else {
    initAllAutocompletes();
}

document.addEventListener('livewire:navigated', initAllAutocompletes);

LazyUI.onNavigate(() => {
    LazyAutocomplete.closeAll();
});
