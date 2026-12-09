// LazyUI Repeater Component — Dynamic Form Rows (Add, Clone, Remove, Reorder, Collapse, Laravel Array Auto-Index)
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeRepeaters = new Set();
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];

function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function reinitLazyComponents(container) {
    if (!container) return;
    const globals = [
        window.LazySelect,
        window.LazyDatePicker,
        window.LazyTimePicker,
        window.LazyColorPicker,
        window.LazyAutocomplete,
        window.LazySlider,
        window.LazyOtpInput,
        window.LazyInput,
        window.LazyMotion,
    ];
    globals.forEach((mod) => {
        if (typeof mod?.init === 'function') {
            try {
                mod.init(container);
            } catch {
                // Ignore component re-init errors
            }
        }
    });
}

function copyFormValues(source, target) {
    const srcFields = source.querySelectorAll('input, select, textarea');
    const dstFields = target.querySelectorAll('input, select, textarea');

    srcFields.forEach((src, i) => {
        const dst = dstFields[i];
        if (!dst) return;

        if (src.tagName === 'SELECT') {
            Array.from(src.options).forEach((opt, oi) => {
                if (dst.options[oi]) dst.options[oi].selected = opt.selected;
            });
            dst.value = src.value;
        } else if (src.type === 'checkbox' || src.type === 'radio') {
            dst.checked = src.checked;
        } else {
            dst.value = src.value;
        }
    });
}

class RepeaterComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.repeater';
    static EVENT_PREFIX = 'lazy-repeater-';

    constructor(element) {
        super(element);
        this.baseName = element.dataset.name || 'items';
        this.min = Math.max(0, Number.parseInt(element.dataset.min || '0', 10) || 0);
        const rawMax = element.dataset.max;
        this.max = rawMax !== undefined && rawMax !== '' ? Number.parseInt(rawMax, 10) : null;

        this.listEl = element.querySelector('[data-repeater-list]');
        this.emptyEl = element.querySelector('[data-repeater-empty]');
        this.templateEl = element.querySelector('[data-repeater-template]');
        this.addBtn = element.querySelector('[data-repeater-add]');
        this.counterEl = element.querySelector('[data-repeater-counter]');

        this.draggedItem = null;
        this.dragStartIndex = -1;

        this.handleClick = this.handleClick.bind(this);
        this.handlePointerDown = this.handlePointerDown.bind(this);
        this.handlePointerUp = this.handlePointerUp.bind(this);
        this.handleDragStart = this.handleDragStart.bind(this);
        this.handleDragOver = this.handleDragOver.bind(this);
        this.handleDragEnd = this.handleDragEnd.bind(this);

        this.element.addEventListener('click', this.handleClick);
        this.element.addEventListener('pointerdown', this.handlePointerDown);
        document.addEventListener('pointerup', this.handlePointerUp);
        this.listEl?.addEventListener('dragstart', this.handleDragStart);
        this.listEl?.addEventListener('dragover', this.handleDragOver);
        this.listEl?.addEventListener('dragend', this.handleDragEnd);
        this.listEl?.addEventListener('drop', this.handleDragEnd);

        this.reindex();
        activeRepeaters.add(this);
    }

    getItems() {
        if (!this.listEl) return [];
        return Array.from(this.listEl.querySelectorAll(':scope > [data-repeater-item]'));
    }

    count() {
        return this.getItems().length;
    }

    canAdd() {
        return this.max === null || this.count() < this.max;
    }

    canRemove() {
        return this.count() > this.min;
    }

    handleClick(event) {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const addBtn = target.closest('[data-repeater-add]');
        if (addBtn && addBtn.closest('[data-lazy-repeater]') === this.element) {
            event.preventDefault();
            this.add();
            return;
        }

        const item = target.closest('[data-repeater-item]');
        if (!item || item.closest('[data-lazy-repeater]') !== this.element) return;

        if (target.closest('[data-repeater-remove]')) {
            event.preventDefault();
            this.removeItem(item);
        } else if (target.closest('[data-repeater-clone]')) {
            event.preventDefault();
            this.cloneItem(item);
        } else if (target.closest('[data-repeater-up]')) {
            event.preventDefault();
            const idx = this.getItems().indexOf(item);
            if (idx > 0) this.move(idx, idx - 1);
        } else if (target.closest('[data-repeater-down]')) {
            event.preventDefault();
            const items = this.getItems();
            const idx = items.indexOf(item);
            if (idx >= 0 && idx < items.length - 1) this.move(idx, idx + 1);
        } else if (target.closest('[data-repeater-toggle]')) {
            event.preventDefault();
            this.toggleCollapse(item);
        }
    }

    add() {
        if (!this.canAdd() || !this.listEl) return null;

        let newItem = null;
        const nextIndex = this.count();

        if (this.templateEl) {
            const html = this.templateEl.innerHTML.replace(/__INDEX__/g, String(nextIndex));
            const temp = document.createElement('div');
            temp.innerHTML = html.trim();
            newItem = temp.querySelector('[data-repeater-item]') || temp.firstElementChild;
        } else {
            const first = this.getItems()[0];
            if (first) {
                newItem = first.cloneNode(true);
                newItem.querySelectorAll('input, select, textarea').forEach((f) => {
                    if (f.type === 'checkbox' || f.type === 'radio') {
                        f.checked = false;
                    } else if (f.tagName === 'SELECT') {
                        f.selectedIndex = 0;
                    } else {
                        f.value = '';
                    }
                });
            }
        }

        if (!newItem) return null;

        this.listEl.appendChild(newItem);
        this.reindex();
        reinitLazyComponents(newItem);
        this.animateRowEnter(newItem);

        const firstInput = newItem.querySelector('input:not([type="hidden"]), select, textarea');
        firstInput?.focus?.();

        this.emit('lazy-repeater-add', { id: this.element.id || null, index: this.count() - 1, item: newItem });
        this.emit('lazy-repeater-change', { id: this.element.id || null, count: this.count() });
        return newItem;
    }

    clone(index) {
        const item = this.getItems()[index];
        return item ? this.cloneItem(item) : null;
    }

    cloneItem(sourceItem) {
        if (!this.canAdd() || !this.listEl || !sourceItem) return null;

        const cloned = sourceItem.cloneNode(true);
        copyFormValues(sourceItem, cloned);

        sourceItem.insertAdjacentElement('afterend', cloned);
        this.reindex();
        reinitLazyComponents(cloned);
        this.animateRowEnter(cloned);

        const idx = this.getItems().indexOf(cloned);
        this.emit('lazy-repeater-clone', { id: this.element.id || null, index: idx, item: cloned });
        this.emit('lazy-repeater-change', { id: this.element.id || null, count: this.count() });
        return cloned;
    }

    remove(index) {
        const item = this.getItems()[index];
        if (item) this.removeItem(item);
    }

    removeItem(item) {
        if (!this.canRemove() || !item) return;

        const idx = this.getItems().indexOf(item);
        const finalize = () => {
            item.remove();
            this.reindex();
            this.emit('lazy-repeater-remove', { id: this.element.id || null, index: idx });
            this.emit('lazy-repeater-change', { id: this.element.id || null, count: this.count() });
        };

        if (prefersReducedMotion()) {
            finalize();
            return;
        }

        const anim = animate(
            item,
            { opacity: 0, y: -6, scale: 0.985 },
            { duration: 0.16, ease: [0.22, 1, 0.36, 1] },
        );
        anim.finished?.then?.(finalize).catch?.(finalize);
    }

    move(fromIndex, toIndex) {
        const items = this.getItems();
        if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= items.length || toIndex >= items.length) {
            return;
        }

        const moving = items[fromIndex];
        const target = items[toIndex];

        if (fromIndex < toIndex) {
            target.insertAdjacentElement('afterend', moving);
        } else {
            target.insertAdjacentElement('beforebegin', moving);
        }

        this.reindex();

        if (!prefersReducedMotion()) {
            const yFrom = fromIndex < toIndex ? -10 : 10;
            const anim = animate(moving, { y: [yFrom, 0] }, { duration: 0.24, ease: EASE_OUT_EXPO });
            anim.finished?.then?.(() => {
                if (moving.isConnected) moving.style.transform = '';
            }).catch?.(() => {});
        }

        this.emit('lazy-repeater-reorder', { id: this.element.id || null, from: fromIndex, to: toIndex });
        this.emit('lazy-repeater-change', { id: this.element.id || null, count: this.count() });
    }

    toggleCollapse(item) {
        const body = item.querySelector('[data-repeater-body]');
        const toggleBtn = item.querySelector('[data-repeater-toggle]');
        const chevron = item.querySelector('[data-repeater-chevron]');
        if (!body) return;

        const nextCollapsed = item.dataset.collapsed !== 'true';
        item.dataset.collapsed = String(nextCollapsed);
        body.hidden = nextCollapsed;
        toggleBtn?.setAttribute('aria-expanded', String(!nextCollapsed));
        chevron?.classList.toggle('-rotate-90', nextCollapsed);
    }

    animateRowEnter(row) {
        if (prefersReducedMotion() || !row) return;
        const anim = animate(
            row,
            { opacity: [0.001, 1], y: [10, 0], scale: [0.985, 1] },
            { duration: 0.28, ease: EASE_OUT_EXPO },
        );
        anim.finished?.then?.(() => {
            if (row.isConnected) row.style.transform = '';
        }).catch?.(() => {});
    }

    reindex() {
        const items = this.getItems();
        const total = items.length;
        const nameRegex = new RegExp(`^${escapeRegExp(this.baseName)}\\[(?:\\d+|__INDEX__)\\]`);
        const canAddNow = this.canAdd();
        const canRemoveNow = this.canRemove();

        items.forEach((item, index) => {
            const prevIndex = item.dataset.repeaterIndex;
            item.dataset.repeaterIndex = String(index);

            const badge = item.querySelector('[data-repeater-badge]');
            if (badge) {
                badge.textContent = `#${index + 1}`;
            }

            item.querySelectorAll('[name]').forEach((field) => {
                const currentName = field.getAttribute('name') || '';
                if (nameRegex.test(currentName)) {
                    field.setAttribute('name', currentName.replace(nameRegex, `${this.baseName}[${index}]`));
                } else if (currentName.includes('__INDEX__')) {
                    field.setAttribute('name', currentName.replace(/__INDEX__/g, String(index)));
                }
            });

            if (prevIndex !== undefined && prevIndex !== String(index)) {
                const token = escapeRegExp(prevIndex);
                const idPattern = new RegExp(`(-|_)${token}(?=-|_|$)`);
                item.querySelectorAll('[id]').forEach((el) => {
                    const id = el.getAttribute('id');
                    if (id && (id.includes('__INDEX__') || idPattern.test(id))) {
                        el.setAttribute('id', id.includes('__INDEX__') ? id.replace(/__INDEX__/g, String(index)) : id.replace(idPattern, `$1${index}`));
                    }
                });
                item.querySelectorAll('label[for]').forEach((lbl) => {
                    const forAttr = lbl.getAttribute('for');
                    if (forAttr && (forAttr.includes('__INDEX__') || idPattern.test(forAttr))) {
                        lbl.setAttribute('for', forAttr.includes('__INDEX__') ? forAttr.replace(/__INDEX__/g, String(index)) : forAttr.replace(idPattern, `$1${index}`));
                    }
                });
            }

            const upBtn = item.querySelector('[data-repeater-up]');
            if (upBtn) upBtn.disabled = index === 0;

            const downBtn = item.querySelector('[data-repeater-down]');
            if (downBtn) downBtn.disabled = index === total - 1;

            const removeBtn = item.querySelector('[data-repeater-remove]');
            if (removeBtn) removeBtn.disabled = !canRemoveNow;

            const cloneBtn = item.querySelector('[data-repeater-clone]');
            if (cloneBtn) cloneBtn.disabled = !canAddNow;
        });

        if (this.addBtn) {
            this.addBtn.disabled = !canAddNow;
        }
        if (this.emptyEl) {
            this.emptyEl.hidden = total > 0;
        }
        if (this.counterEl) {
            this.counterEl.textContent = this.max !== null ? `${total} / ${this.max}` : `${total} ${total === 1 ? 'item' : 'items'}`;
        }
    }

    handlePointerDown(event) {
        const handle = event.target instanceof Element ? event.target.closest('[data-repeater-handle]') : null;
        if (!handle || handle.closest('[data-lazy-repeater]') !== this.element) return;
        const item = handle.closest('[data-repeater-item]');
        if (item) {
            item.setAttribute('draggable', 'true');
        }
    }

    handlePointerUp() {
        this.getItems().forEach((item) => {
            if (item !== this.draggedItem && item.getAttribute('draggable') === 'true') {
                item.removeAttribute('draggable');
            }
        });
    }

    handleDragStart(event) {
        const item = event.target instanceof Element ? event.target.closest('[data-repeater-item]') : null;
        if (!item || item.closest('[data-lazy-repeater]') !== this.element || item.getAttribute('draggable') !== 'true') {
            return;
        }

        this.draggedItem = item;
        this.dragStartIndex = this.getItems().indexOf(item);
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(this.dragStartIndex));
        item.classList.add('opacity-50', 'ring-2', 'ring-accent/40');
    }

    handleDragOver(event) {
        if (!this.draggedItem || !this.listEl) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';

        const target = event.target instanceof Element ? event.target.closest('[data-repeater-item]') : null;
        if (!target || target === this.draggedItem || target.parentElement !== this.listEl) return;

        const rect = target.getBoundingClientRect();
        const after = event.clientY > rect.top + rect.height / 2;
        if (after) {
            if (target.nextElementSibling !== this.draggedItem) {
                target.insertAdjacentElement('afterend', this.draggedItem);
            }
        } else if (target.previousElementSibling !== this.draggedItem) {
            target.insertAdjacentElement('beforebegin', this.draggedItem);
        }
    }

    handleDragEnd(event) {
        if (!this.draggedItem) return;
        if (event.type === 'drop') event.preventDefault();

        const item = this.draggedItem;
        const from = this.dragStartIndex;
        const to = this.getItems().indexOf(item);

        item.classList.remove('opacity-50', 'ring-2', 'ring-accent/40');
        item.removeAttribute('draggable');
        this.draggedItem = null;
        this.dragStartIndex = -1;

        this.reindex();

        if (from >= 0 && to >= 0 && from !== to) {
            this.emit('lazy-repeater-reorder', { id: this.element.id || null, from, to });
            this.emit('lazy-repeater-change', { id: this.element.id || null, count: this.count() });
        }
    }

    destroy() {
        this.element.removeEventListener('click', this.handleClick);
        this.element.removeEventListener('pointerdown', this.handlePointerDown);
        document.removeEventListener('pointerup', this.handlePointerUp);
        this.listEl?.removeEventListener('dragstart', this.handleDragStart);
        this.listEl?.removeEventListener('dragover', this.handleDragOver);
        this.listEl?.removeEventListener('dragend', this.handleDragEnd);
        this.listEl?.removeEventListener('drop', this.handleDragEnd);
        activeRepeaters.delete(this);
    }
}

function initAllRepeaters(root = document) {
    root.querySelectorAll('[data-lazy-repeater]').forEach((el) => {
        if (!RepeaterComponent.getInstance(el)) {
            new RepeaterComponent(el);
        }
    });
}

function destroyAllRepeaters() {
    Array.from(activeRepeaters).forEach((inst) => {
        inst.destroy();
        inst.dispose();
    });
}

function resolveRepeater(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    return el ? RepeaterComponent.getOrCreateInstance(el) : null;
}

window.LazyRepeater = {
    get: resolveRepeater,
    init: initAllRepeaters,
    destroy: destroyAllRepeaters,
};

const offNavigate = LazyUI.onNavigate(destroyAllRepeaters);
const onNavigated = () => initAllRepeaters(document);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onNavigated, { once: true });
} else {
    initAllRepeaters(document);
}
document.addEventListener('livewire:navigated', onNavigated);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllRepeaters();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', onNavigated);
        document.removeEventListener('livewire:navigated', onNavigated);
    });
}
