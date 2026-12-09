// LazyUI Command Palette Component (Modal Ctrl/Cmd+K & Inline, Scope Chips, Match Highlight, Async Search)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeCommands = new Set();
const SPRING_DIALOG = { type: 'spring', stiffness: 450, damping: 24, mass: 0.68 };

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightElement(el, query) {
    if (!el) return;
    if (el.dataset.rawText === undefined) {
        el.dataset.rawText = el.textContent || '';
    }
    const raw = el.dataset.rawText;
    if (!query) {
        if (el.textContent !== raw) el.textContent = raw;
        return;
    }

    const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
    const parts = raw.split(regex);
    if (parts.length <= 1) {
        if (el.textContent !== raw) el.textContent = raw;
        return;
    }

    el.innerHTML = parts
        .map((part, idx) =>
            idx % 2 === 1
                ? `<mark class="rounded bg-accent/20 px-0.5 text-accent">${escapeHtml(part)}</mark>`
                : escapeHtml(part),
        )
        .join('');
}

class CommandComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.command';
    static EVENT_PREFIX = 'lazy-command-';

    constructor(element) {
        super(element);
        this.inline = element.dataset.inline === 'true';
        this.shortcut = (element.dataset.shortcut || '').toLowerCase();
        this.src = element.dataset.src || '';
        this.debounceMs = Number.parseInt(element.dataset.debounce || '200', 10) || 200;

        this.dialog = element.querySelector('[data-lazy-command-dialog]');
        this.panel = element.querySelector('[data-lazy-command-panel]');
        this.trigger = element.querySelector('[data-lazy-command-trigger]');
        this.input = element.querySelector('[data-lazy-command-input]');
        this.clearBtn = element.querySelector('[data-lazy-command-clear]');
        this.closeBtn = element.querySelector('[data-lazy-command-close]');
        this.spinner = element.querySelector('[data-lazy-command-spinner]');
        this.listEl = element.querySelector('[data-lazy-command-list]');

        this.activeScopes = new Set();
        this.activeIndex = -1;
        this.panelAnim = null;
        this.searchTimer = null;
        this.abortController = null;
        this.returnFocusEl = null;

        this.bindEvents();
        this.filter();
        activeCommands.add(this);
    }

    bindEvents() {
        this.onTriggerClick = () => this.open();
        this.onCloseClick = () => this.close();
        this.onClearClick = () => {
            if (this.input) {
                this.input.value = '';
                this.input.focus();
            }
            this.handleSearchChange();
        };
        this.onInput = () => this.handleSearchChange();
        this.onKeyDown = (e) => this.handleKeyDown(e);
        this.onDialogClick = (e) => {
            if (e.target === this.dialog) this.close();
        };
        this.onDialogCancel = (e) => {
            e.preventDefault();
            this.close();
        };
        this.onListClick = (e) => this.handleListClick(e);
        this.onScopeClick = (e) => this.handleScopeClick(e);

        this.trigger?.addEventListener('click', this.onTriggerClick);
        this.closeBtn?.addEventListener('click', this.onCloseClick);
        this.clearBtn?.addEventListener('click', this.onClearClick);
        this.input?.addEventListener('input', this.onInput);
        this.input?.addEventListener('keydown', this.onKeyDown);
        this.dialog?.addEventListener('click', this.onDialogClick);
        this.dialog?.addEventListener('cancel', this.onDialogCancel);
        this.listEl?.addEventListener('click', this.onListClick);
        this.element.querySelector('[data-lazy-command-scopes]')?.addEventListener('click', this.onScopeClick);
    }

    get isOpen() {
        return this.inline || Boolean(this.dialog?.open);
    }

    open() {
        if (this.inline || !this.dialog || this.dialog.open) return;

        this.returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        this.dialog.showModal();
        this.filter();

        if (!prefersReducedMotion() && this.panel) {
            this.panelAnim?.stop?.();
            this.panelAnim = animate(this.panel, { opacity: [0, 1], scale: [0.96, 1], y: [-8, 0] }, SPRING_DIALOG);
            this.panelAnim.finished?.then?.(() => {
                if (this.panel.isConnected) this.panel.style.transform = '';
            }).catch?.(() => {});
        }

        requestAnimationFrame(() => {
            this.input?.focus();
            this.input?.select?.();
        });

        this.emit('lazy-command-open', { id: this.element.id || null });
    }

    close(immediate = false) {
        if (this.inline || !this.dialog || !this.dialog.open) return;

        this.panelAnim?.stop?.();

        const finalize = () => {
            if (this.dialog?.open) this.dialog.close();
            if (this.panel) {
                this.panel.style.opacity = '';
                this.panel.style.transform = '';
            }
            this.returnFocusEl?.focus?.();
            this.returnFocusEl = null;
            this.emit('lazy-command-close', { id: this.element.id || null });
        };

        if (immediate || prefersReducedMotion() || !this.panel) {
            finalize();
            return;
        }

        this.panelAnim = animate(
            this.panel,
            { opacity: 0, scale: 0.97, y: -6 },
            { duration: 0.14, ease: [0.22, 1, 0.36, 1] },
        );
        this.panelAnim.finished?.then?.(finalize).catch?.(finalize);
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    handleScopeClick(event) {
        const btn = event.target instanceof Element ? event.target.closest('[data-lazy-command-scope]') : null;
        if (!btn) return;

        const val = btn.dataset.lazyCommandScope;
        if (!val) return;

        if (this.activeScopes.has(val)) {
            this.activeScopes.delete(val);
            btn.dataset.active = 'false';
            btn.querySelector('[data-scope-clear]')?.setAttribute('hidden', '');
        } else {
            this.activeScopes.add(val);
            btn.dataset.active = 'true';
            btn.querySelector('[data-scope-clear]')?.removeAttribute('hidden');
        }

        this.filter();
        if (this.src) {
            this.fetchRemote(this.input?.value?.trim() || '');
        }
        this.input?.focus();
    }

    setScope(scope) {
        this.activeScopes.clear();
        if (scope) {
            this.activeScopes.add(String(scope));
        }
        this.element.querySelectorAll('[data-lazy-command-scope]').forEach((btn) => {
            const active = this.activeScopes.has(btn.dataset.lazyCommandScope);
            btn.dataset.active = String(active);
            const clearEl = btn.querySelector('[data-scope-clear]');
            if (clearEl) clearEl.hidden = !active;
        });
        this.filter();
    }

    setQuery(q) {
        if (this.input) {
            this.input.value = String(q ?? '');
        }
        this.handleSearchChange();
    }

    handleSearchChange() {
        const q = this.input?.value?.trim() || '';
        if (this.clearBtn) {
            this.clearBtn.hidden = q === '';
        }

        this.emit('lazy-command-search', {
            id: this.element.id || null,
            query: q,
            scopes: Array.from(this.activeScopes),
        });

        this.filter();

        if (this.src) {
            clearTimeout(this.searchTimer);
            this.searchTimer = setTimeout(() => {
                this.fetchRemote(q);
            }, this.debounceMs);
        }
    }

    async fetchRemote(query) {
        if (!this.src) return;
        this.abortController?.abort();
        this.abortController = new AbortController();
        if (this.spinner) this.spinner.hidden = false;

        try {
            const url = new URL(this.src, window.location.origin);
            url.searchParams.set('q', query);
            if (this.activeScopes.size > 0) {
                url.searchParams.set('scope', Array.from(this.activeScopes).join(','));
            }
            const res = await fetch(url.toString(), {
                headers: { Accept: 'application/json' },
                signal: this.abortController.signal,
            });
            if (!res.ok) return;
            const data = await res.json();
            this.setResults(data?.groups || data?.items || data || []);
        } catch (err) {
            if (err?.name !== 'AbortError') {
                // Ignore transient network errors
            }
        } finally {
            if (this.spinner) this.spinner.hidden = true;
        }
    }

    setResults(groupsOrItems) {
        if (!this.listEl) return;

        const emptyEl = this.listEl.querySelector('[data-lazy-command-empty]');
        this.listEl.querySelectorAll('[data-lazy-command-group], [data-lazy-command-item-wrap]').forEach((n) => n.remove());

        const groups = Array.isArray(groupsOrItems) && groupsOrItems.length > 0 && Array.isArray(groupsOrItems[0]?.items)
            ? groupsOrItems
            : [{ label: null, items: Array.isArray(groupsOrItems) ? groupsOrItems : [] }];

        const fragment = document.createDocumentFragment();
        groups.forEach((grp) => {
            const grpEl = document.createElement('div');
            grpEl.setAttribute('data-lazy-command-group', '');
            grpEl.className = 'mb-2 last:mb-0';

            if (grp.label) {
                grpEl.innerHTML = `<div class="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-muted select-none"><span>${escapeHtml(grp.label)}</span><span data-lazy-command-group-count class="font-mono text-[10px] text-muted/80 tabular-nums"></span></div>`;
            }

            const itemsWrap = document.createElement('div');
            itemsWrap.setAttribute('data-lazy-command-group-items', '');
            itemsWrap.className = 'space-y-0.5';

            (grp.items || []).forEach((item) => {
                const wrap = document.createElement('div');
                wrap.setAttribute('data-lazy-command-item-wrap', '');
                if (item.scope) wrap.setAttribute('data-scope', item.scope);

                const tag = item.href ? 'a' : 'button';
                const node = document.createElement(tag);
                if (tag === 'a') {
                    node.href = item.href;
                } else {
                    node.type = 'button';
                }
                node.setAttribute('data-lazy-command-item', '');
                if (item.value !== undefined) node.setAttribute('data-value', String(item.value));
                if (item.scope) node.setAttribute('data-scope', String(item.scope));
                if (item.keywords) node.setAttribute('data-keywords', String(item.keywords));
                node.className = 'group/cmd-item flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-primary transition-colors duration-100 hover:bg-elevated/75 focus:outline-none data-[active=true]:bg-elevated';

                const subtitleHtml = item.subtitle ? `<span data-cmd-subtitle class="truncate text-xs text-muted">${escapeHtml(item.subtitle)}</span>` : '';
                const metaHtml = item.meta !== undefined && item.meta !== null ? `<span class="font-mono text-[11px] text-muted tabular-nums">${escapeHtml(item.meta)}</span>` : '';
                const kbdHtml = item.kbd ? `<kbd class="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-subtle/70 bg-elevated/80 px-1.5 font-mono text-[10px] font-medium text-muted select-none">${escapeHtml(item.kbd)}</kbd>` : '';

                node.innerHTML = `
                    <div class="flex min-w-0 flex-1 items-center gap-2.5">
                        <div class="flex min-w-0 flex-1 items-baseline gap-2">
                            <span data-cmd-title class="truncate text-[13px] font-medium text-primary">${escapeHtml(item.title || item.label || '')}</span>
                            ${subtitleHtml}
                        </div>
                    </div>
                    ${metaHtml || kbdHtml ? `<div class="flex shrink-0 items-center gap-2">${metaHtml}${kbdHtml}</div>` : ''}
                `;

                wrap.appendChild(node);
                itemsWrap.appendChild(wrap);
            });

            grpEl.appendChild(itemsWrap);
            fragment.appendChild(grpEl);
        });

        if (emptyEl) {
            this.listEl.insertBefore(fragment, emptyEl);
        } else {
            this.listEl.appendChild(fragment);
        }

        this.filter();
    }

    filter() {
        if (!this.listEl) return;

        const q = (this.input?.value || '').trim();
        const qLower = q.toLowerCase();
        const scopes = this.activeScopes;
        let totalVisible = 0;

        this.listEl.querySelectorAll('[data-lazy-command-group]').forEach((group) => {
            let groupVisible = 0;

            group.querySelectorAll('[data-lazy-command-item-wrap]').forEach((wrap) => {
                const item = wrap.querySelector('[data-lazy-command-item]');
                if (!item) return;

                const titleEl = item.querySelector('[data-cmd-title]');
                const subEl = item.querySelector('[data-cmd-subtitle]');
                const titleRaw = titleEl?.dataset.rawText ?? titleEl?.textContent ?? '';
                const subRaw = subEl?.dataset.rawText ?? subEl?.textContent ?? '';
                const keywords = item.dataset.keywords || '';
                const itemScope = item.dataset.scope || wrap.dataset.scope || '';

                const scopeMatch = scopes.size === 0 || (itemScope !== '' && scopes.has(itemScope));
                const haystack = `${titleRaw} ${subRaw} ${keywords}`.toLowerCase();
                const textMatch = qLower === '' || haystack.includes(qLower);

                const show = scopeMatch && textMatch;
                wrap.hidden = !show;

                if (show) {
                    groupVisible++;
                    totalVisible++;
                    highlightElement(titleEl, q);
                    highlightElement(subEl, q);
                }
            });

            group.hidden = groupVisible === 0;
            const countEl = group.querySelector('[data-lazy-command-group-count]');
            if (countEl) {
                countEl.textContent = String(groupVisible);
            }
        });

        const emptyEl = this.listEl.querySelector('[data-lazy-command-empty]');
        if (emptyEl) {
            emptyEl.hidden = totalVisible > 0;
        }

        const visibleItems = this.getVisibleItems();
        this.setActiveIndex(visibleItems.length > 0 ? 0 : -1, false);
    }

    getVisibleItems() {
        if (!this.listEl) return [];
        return Array.from(this.listEl.querySelectorAll('[data-lazy-command-item]')).filter((el) => {
            if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
            const wrap = el.closest('[data-lazy-command-item-wrap]');
            const group = el.closest('[data-lazy-command-group]');
            return !wrap?.hidden && !group?.hidden;
        });
    }

    setActiveIndex(index, scroll = true) {
        const items = this.getVisibleItems();
        this.activeIndex = index;
        items.forEach((el, i) => {
            const active = i === index;
            el.setAttribute('data-active', active ? 'true' : 'false');
            if (active && scroll) {
                el.scrollIntoView({ block: 'nearest' });
            }
        });
    }

    handleKeyDown(event) {
        const items = this.getVisibleItems();
        if (items.length === 0) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.setActiveIndex((this.activeIndex + 1) % items.length);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.setActiveIndex((this.activeIndex - 1 + items.length) % items.length);
        } else if (event.key === 'Home') {
            event.preventDefault();
            this.setActiveIndex(0);
        } else if (event.key === 'End') {
            event.preventDefault();
            this.setActiveIndex(items.length - 1);
        } else if (event.key === 'Enter' && this.activeIndex >= 0 && items[this.activeIndex]) {
            event.preventDefault();
            items[this.activeIndex].click();
        }
    }

    handleListClick(event) {
        const item = event.target instanceof Element ? event.target.closest('[data-lazy-command-item]') : null;
        if (!item || item.disabled || item.getAttribute('aria-disabled') === 'true') return;

        const titleEl = item.querySelector('[data-cmd-title]');
        const label = titleEl?.dataset.rawText ?? titleEl?.textContent?.trim() ?? item.textContent?.trim() ?? '';

        this.emit('lazy-command-select', {
            id: this.element.id || null,
            value: item.dataset.value ?? label,
            label,
            item,
        });

        if (!this.inline && !item.hasAttribute('data-keep-open')) {
            this.close();
        }
    }

    destroy() {
        clearTimeout(this.searchTimer);
        this.abortController?.abort();
        this.panelAnim?.stop?.();
        this.trigger?.removeEventListener('click', this.onTriggerClick);
        this.closeBtn?.removeEventListener('click', this.onCloseClick);
        this.clearBtn?.removeEventListener('click', this.onClearClick);
        this.input?.removeEventListener('input', this.onInput);
        this.input?.removeEventListener('keydown', this.onKeyDown);
        this.dialog?.removeEventListener('click', this.onDialogClick);
        this.dialog?.removeEventListener('cancel', this.onDialogCancel);
        this.listEl?.removeEventListener('click', this.onListClick);
        this.element.querySelector('[data-lazy-command-scopes]')?.removeEventListener('click', this.onScopeClick);
        activeCommands.delete(this);
    }
}

function handleDocumentClick(event) {
    const trigger = event.target instanceof Element ? event.target.closest('[data-lazy-command-open]') : null;
    if (!trigger) return;
    const id = trigger.getAttribute('data-lazy-command-open');
    if (id) {
        event.preventDefault();
        resolveCommand(id)?.open();
    }
}

function handleDocumentKeyDown(event) {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();

    for (const inst of activeCommands) {
        if (!inst.inline && inst.shortcut && inst.shortcut === key) {
            event.preventDefault();
            inst.toggle();
            return;
        }
    }
}

function initAllCommands(root = document) {
    root.querySelectorAll('[data-lazy-command]').forEach((el) => {
        if (!CommandComponent.getInstance(el)) {
            new CommandComponent(el);
        }
    });
}

function destroyAllCommands() {
    Array.from(activeCommands).forEach((inst) => {
        inst.close(true);
        inst.destroy();
        inst.dispose();
    });
}

function resolveCommand(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    return el ? CommandComponent.getOrCreateInstance(el) : null;
}

window.LazyCommand = {
    get: resolveCommand,
    init: initAllCommands,
    destroy: destroyAllCommands,
};

if (!window.__lazyCommandBound) {
    window.__lazyCommandBound = true;
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('keydown', handleDocumentKeyDown);
}

const offNavigate = LazyUI.onNavigate(destroyAllCommands);
const onNavigated = () => initAllCommands(document);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onNavigated, { once: true });
} else {
    initAllCommands(document);
}
document.addEventListener('livewire:navigated', onNavigated);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllCommands();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', onNavigated);
        document.removeEventListener('livewire:navigated', onNavigated);
    });
}
