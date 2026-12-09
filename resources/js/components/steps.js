// LazyUI Steps / Multi-Step Wizard Component
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion } from '../core/index.js';

const activeSteps = new Set();

const INDICATOR_CLASSES = [
    'bg-accent',
    'text-accent-foreground',
    'bg-accent/12',
    'bg-accent/15',
    'bg-accent/25',
    'text-accent',
    'ring-2',
    'ring-accent',
    'ring-accent/35',
    'ring-offset-2',
    'ring-offset-card',
    'bg-danger',
    'text-white',
    'bg-danger/12',
    'bg-danger/15',
    'text-danger',
    'ring-danger',
    'ring-danger/35',
    'bg-elevated',
    'bg-card',
    'bg-primary/70',
    'text-canvas',
    'border',
    'border-strong/60',
    'bg-transparent',
    'text-transparent',
    'text-muted',
    'ring-1',
    'ring-subtle',
];

const CHEVRON_CLASSES = [
    'bg-primary',
    'text-canvas',
    'hover:opacity-90',
    'bg-accent/18',
    'text-accent',
    'bg-danger/18',
    'text-danger',
    'bg-elevated/65',
    'text-muted',
    'hover:bg-elevated',
];

const CARD_CLASSES = [
    'border-accent',
    'bg-accent/6',
    'ring-1',
    'ring-accent/20',
    'border-subtle',
    'bg-card',
    'hover:bg-elevated/45',
    'border-danger',
    'bg-danger/6',
    'ring-danger/20',
    'border-subtle/80',
    'bg-card/60',
    'hover:bg-elevated/30',
];

class StepsComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.steps';
    static EVENT_PREFIX = 'lazy-steps-';

    constructor(element) {
        super(element);
        this.current = Number.parseInt(element.dataset.current || '1', 10) || 1;
        this.linear = element.dataset.linear !== 'false';
        this.validate = element.dataset.validate !== 'false';
        this.panelAnim = null;
        this.shakeAnim = null;
        this.statusOverrides = new Map();
        this.beforeChangeGuards = new Set();

        this.items = Array.from(element.querySelectorAll(':scope > [data-lazy-steps-list] > [data-lazy-steps-item]'));
        this.panels = Array.from(element.querySelectorAll(':scope > [data-lazy-steps-panels] > [data-lazy-steps-panel]'));

        this.items.forEach((item, idx) => {
            if (!item.dataset.step) {
                item.dataset.step = String(idx + 1);
                const numEl = item.querySelector('[data-step-num]');
                if (numEl && numEl.textContent.trim() === '') {
                    numEl.textContent = String(idx + 1);
                }
            }
            const explicit = item.dataset.explicitStatus;
            if (explicit) {
                this.statusOverrides.set(Number.parseInt(item.dataset.step, 10), explicit);
            }
        });

        this.handleClick = this.handleClick.bind(this);
        this.element.addEventListener('click', this.handleClick);

        this.syncUI(false);
        activeSteps.add(this);
    }

    get total() {
        return Math.max(this.items.length, this.panels.length);
    }

    handleClick(event) {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const nextBtn = target.closest('[data-lazy-steps-next]');
        if (nextBtn && this.element.contains(nextBtn)) {
            event.preventDefault();
            this.next();
            return;
        }

        const prevBtn = target.closest('[data-lazy-steps-prev]');
        if (prevBtn && this.element.contains(prevBtn)) {
            event.preventDefault();
            this.prev();
            return;
        }

        const goBtn = target.closest('[data-lazy-steps-go]');
        if (goBtn && this.element.contains(goBtn)) {
            event.preventDefault();
            const step = Number.parseInt(goBtn.dataset.lazyStepsGo || '', 10);
            if (Number.isFinite(step)) {
                this.go(step);
            }
            return;
        }

        const trigger = target.closest('[data-lazy-steps-trigger]');
        if (trigger && this.element.contains(trigger)) {
            const item = trigger.closest('[data-lazy-steps-item]');
            const step = Number.parseInt(item?.dataset.step || '', 10);
            if (!Number.isFinite(step) || step === this.current) return;
            if (this.linear && step > this.current + 1) return;
            this.go(step);
        }
    }

    validateCurrentPanel() {
        const activePanel = this.panels.find((p) => Number.parseInt(p.dataset.step || '0', 10) === this.current);
        if (!activePanel) return true;

        const fields = Array.from(activePanel.querySelectorAll('input, select, textarea')).filter(
            (field) => !field.disabled && field.type !== 'hidden' && field.offsetParent !== null,
        );

        for (const field of fields) {
            if (typeof field.checkValidity === 'function' && !field.checkValidity()) {
                field.reportValidity?.();
                field.focus?.();
                this.setStatus(this.current, 'error');
                if (!prefersReducedMotion()) {
                    this.shakeAnim?.stop?.();
                    this.shakeAnim = animate(
                        activePanel,
                        { x: [0, -5, 5, -3, 3, 0] },
                        { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
                    );
                }
                this.emit('lazy-steps-invalid', { id: this.element.id || null, step: this.current });
                return false;
            }
        }

        if (this.statusOverrides.get(this.current) === 'error') {
            this.statusOverrides.delete(this.current);
        }
        return true;
    }

    async go(nextStep) {
        const targetStep = Math.max(1, Math.min(this.total || 1, Number.parseInt(nextStep, 10) || 1));
        if (targetStep === this.current) return false;

        const direction = targetStep > this.current ? 'next' : 'prev';
        const from = this.current;

        if (direction === 'next' && this.validate && !this.validateCurrentPanel()) {
            return false;
        }

        for (const guard of this.beforeChangeGuards) {
            const allowed = await guard({ id: this.element.id || null, from, to: targetStep, direction });
            if (allowed === false) {
                return false;
            }
        }

        if (this.statusOverrides.get(from) === 'error') {
            this.statusOverrides.delete(from);
        }

        this.current = targetStep;
        this.element.dataset.current = String(targetStep);
        this.syncUI(true, direction, from);

        this.emit('lazy-steps-change', {
            id: this.element.id || null,
            step: targetStep,
            previous: from,
            direction,
        });

        return true;
    }

    next() {
        return this.go(this.current + 1);
    }

    prev() {
        return this.go(this.current - 1);
    }

    setStatus(step, status) {
        const num = Number.parseInt(step, 10);
        if (!Number.isFinite(num)) return;
        if (!status || status === 'auto') {
            this.statusOverrides.delete(num);
        } else {
            this.statusOverrides.set(num, status);
        }
        this.syncUI(false);
    }

    resolveStatus(stepNum) {
        const override = this.statusOverrides.get(stepNum);
        if (override) return override;
        if (stepNum < this.current) return 'complete';
        if (stepNum === this.current) return 'current';
        return 'upcoming';
    }

    syncUI(animatePanel = false, direction = 'next', previousStep = null) {
        const variant = this.element.dataset.variant || 'default';
        const isVertical = this.element.dataset.orientation === 'vertical';
        const isBar = variant === 'bar';
        const isCards = variant === 'cards';
        const isChevron = variant === 'chevron';
        const isCentered = variant === 'centered';
        const isIconBar = variant === 'icon-bar';
        const isDetailed = variant === 'detailed';
        const shouldAnimate = animatePanel && !prefersReducedMotion();

        this.items.forEach((item) => {
            const stepNum = Number.parseInt(item.dataset.step || '0', 10);
            const status = this.resolveStatus(stepNum);
            item.dataset.status = status;

            const trigger = item.querySelector('[data-lazy-steps-trigger]');
            if (trigger) {
                trigger.disabled = this.linear && stepNum > this.current + 1;
            }

            if (isChevron) {
                const chev = item.querySelector('[data-step-chevron]');
                if (chev) {
                    chev.classList.remove(...CHEVRON_CLASSES);
                    if (status === 'complete') {
                        chev.classList.add('bg-primary', 'text-canvas', 'hover:opacity-90');
                    } else if (status === 'current') {
                        chev.classList.add('bg-accent/18', 'text-accent');
                    } else if (status === 'error') {
                        chev.classList.add('bg-danger/18', 'text-danger');
                    } else {
                        chev.classList.add('bg-elevated/65', 'text-muted', 'hover:bg-elevated');
                    }
                }
                item.querySelectorAll('[data-step-title]').forEach((titleEl) => {
                    titleEl.classList.remove('text-canvas', 'text-accent', 'text-danger', 'text-primary', 'text-secondary', 'text-muted');
                    titleEl.classList.add(
                        status === 'complete' ? 'text-canvas' : status === 'current' ? 'text-accent' : status === 'error' ? 'text-danger' : 'text-secondary',
                    );
                });
                item.querySelectorAll('[data-step-desc]').forEach((descEl) => {
                    descEl.classList.remove('text-canvas/75', 'text-accent/80', 'text-danger/80', 'text-muted');
                    descEl.classList.add(
                        status === 'complete' ? 'text-canvas/75' : status === 'current' ? 'text-accent/80' : status === 'error' ? 'text-danger/80' : 'text-muted',
                    );
                });
            } else if (isBar) {
                const bar = item.querySelector('[data-step-bar]');
                if (bar) {
                    bar.classList.remove('bg-primary/60', 'bg-accent', 'bg-danger', 'bg-subtle');
                    bar.classList.add(
                        status === 'complete' ? 'bg-primary/60' : status === 'current' ? 'bg-accent' : status === 'error' ? 'bg-danger' : 'bg-subtle',
                    );
                }
                const dot = item.querySelector('[data-step-bar-dot]');
                if (dot) {
                    dot.classList.remove(...INDICATOR_CLASSES);
                    if (status === 'complete') {
                        dot.classList.add('bg-primary/70', 'text-canvas');
                    } else if (status === 'current') {
                        dot.classList.add('bg-accent', 'text-accent-foreground');
                    } else if (status === 'error') {
                        dot.classList.add('bg-danger', 'text-white');
                    } else {
                        dot.classList.add('border', 'border-strong/60', 'bg-transparent');
                    }
                }
                item.querySelector('[data-step-check]')?.classList.toggle('hidden', status !== 'complete');
                item.querySelector('[data-step-current-dot]')?.classList.toggle('hidden', status !== 'current');
                item.querySelector('[data-step-error-icon]')?.classList.toggle('hidden', status !== 'error');
            } else if (isCentered) {
                const indicator = item.querySelector('[data-step-indicator]');
                if (indicator) {
                    indicator.classList.remove(...INDICATOR_CLASSES);
                    if (status === 'complete') {
                        indicator.classList.add('bg-accent', 'text-accent-foreground');
                    } else if (status === 'current') {
                        indicator.classList.add('bg-card', 'text-accent', 'ring-2', 'ring-accent', 'ring-offset-2', 'ring-offset-card');
                    } else if (status === 'error') {
                        indicator.classList.add('bg-danger/12', 'text-danger', 'ring-2', 'ring-danger');
                    } else {
                        indicator.classList.add('bg-card', 'text-muted', 'ring-1', 'ring-subtle');
                    }
                }
                item.querySelector('[data-step-check]')?.classList.toggle('hidden', status !== 'complete');
                item.querySelector('[data-step-error-icon]')?.classList.toggle('hidden', status !== 'error');
                item.querySelector('[data-step-num]')?.classList.toggle('hidden', status === 'complete' || status === 'error');

                const connector = item.querySelector('[data-step-connector]');
                if (connector) {
                    connector.classList.remove('bg-accent', 'bg-subtle');
                    connector.classList.add(status === 'complete' ? 'bg-accent' : 'bg-subtle');
                }
            } else if (isIconBar) {
                const indicator = item.querySelector('[data-step-indicator]');
                if (indicator) {
                    indicator.classList.remove(...INDICATOR_CLASSES);
                    if (status === 'complete') {
                        indicator.classList.add('bg-accent/15', 'text-accent');
                    } else if (status === 'current') {
                        indicator.classList.add('bg-accent/15', 'text-accent', 'ring-1', 'ring-accent/35');
                    } else if (status === 'error') {
                        indicator.classList.add('bg-danger/15', 'text-danger', 'ring-1', 'ring-danger/35');
                    } else {
                        indicator.classList.add('bg-elevated', 'text-muted');
                    }
                }
                const bar = item.querySelector('[data-step-bar]');
                if (bar) {
                    bar.classList.remove('bg-accent', 'bg-danger', 'bg-subtle');
                    bar.classList.add(status === 'error' ? 'bg-danger' : status === 'complete' || status === 'current' ? 'bg-accent' : 'bg-subtle');
                }
                item.querySelectorAll('[data-step-title]').forEach((titleEl) => {
                    titleEl.classList.remove('text-accent', 'text-danger', 'text-primary', 'text-muted');
                    titleEl.classList.add(
                        status === 'error' ? 'text-danger' : status === 'complete' || status === 'current' ? 'text-accent' : 'text-primary',
                    );
                });
            } else if (isDetailed) {
                const dot = item.querySelector('[data-step-detailed-dot]');
                if (dot) {
                    dot.classList.remove(...INDICATOR_CLASSES);
                    if (status === 'complete') {
                        dot.classList.add('bg-accent', 'text-accent-foreground');
                    } else if (status === 'current') {
                        dot.classList.add('bg-card', 'text-accent', 'ring-2', 'ring-accent');
                    } else if (status === 'error') {
                        dot.classList.add('bg-danger', 'text-white');
                    } else {
                        dot.classList.add('bg-accent/25', 'text-transparent');
                    }
                }
                item.querySelector('[data-step-check]')?.classList.toggle('hidden', status !== 'complete');
                item.querySelector('[data-step-current-dot]')?.classList.toggle('hidden', status !== 'current');
                item.querySelector('[data-step-error-icon]')?.classList.toggle('hidden', status !== 'error');

                const connector = item.querySelector('[data-step-connector]');
                if (connector) {
                    connector.classList.remove('bg-accent', 'bg-subtle');
                    connector.classList.add(status === 'complete' ? 'bg-accent' : 'bg-subtle');
                }

                const statusEl = item.querySelector('[data-step-status-text]');
                if (statusEl) {
                    statusEl.textContent = status === 'complete' ? 'Completed' : status === 'current' ? 'In Progress' : status === 'error' ? 'Error' : 'Pending';
                    statusEl.classList.remove('text-success', 'text-accent', 'text-danger', 'text-muted');
                    statusEl.classList.add(
                        status === 'complete' ? 'text-success' : status === 'current' ? 'text-accent' : status === 'error' ? 'text-danger' : 'text-muted',
                    );
                }
            } else if (isCards) {
                const card = item.querySelector('[data-step-card]');
                if (card) {
                    card.classList.remove(...CARD_CLASSES);
                    if (status === 'current') {
                        card.classList.add('border-accent', 'bg-accent/6', 'ring-1', 'ring-accent/20');
                    } else if (status === 'complete') {
                        card.classList.add('border-subtle', 'bg-card', 'hover:bg-elevated/45');
                    } else if (status === 'error') {
                        card.classList.add('border-danger', 'bg-danger/6', 'ring-1', 'ring-danger/20');
                    } else {
                        card.classList.add('border-subtle/80', 'bg-card/60', 'hover:bg-elevated/30');
                    }
                }
                const indicator = item.querySelector('[data-step-indicator]');
                if (indicator) {
                    indicator.classList.remove(...INDICATOR_CLASSES);
                    if (status === 'complete') {
                        indicator.classList.add('bg-accent', 'text-accent-foreground');
                    } else if (status === 'current') {
                        indicator.classList.add('bg-accent/15', 'text-accent', 'ring-1', 'ring-accent/35');
                    } else if (status === 'error') {
                        indicator.classList.add('bg-danger/15', 'text-danger', 'ring-1', 'ring-danger/35');
                    } else {
                        indicator.classList.add('bg-elevated', 'text-muted', 'ring-1', 'ring-subtle');
                    }
                }
                item.querySelector('[data-step-check]')?.classList.toggle('hidden', status !== 'complete');
                item.querySelector('[data-step-error-icon]')?.classList.toggle('hidden', status !== 'error');
                item.querySelector('[data-step-num]')?.classList.toggle('hidden', status === 'complete' || status === 'error');
            } else {
                const indicator = item.querySelector('[data-step-indicator]');
                if (indicator) {
                    indicator.classList.remove(...INDICATOR_CLASSES);
                    if (status === 'complete') {
                        indicator.classList.add('bg-accent', 'text-accent-foreground');
                    } else if (status === 'current') {
                        indicator.classList.add('bg-accent/12', 'text-accent', 'ring-2', 'ring-accent');
                    } else if (status === 'error') {
                        indicator.classList.add('bg-danger/12', 'text-danger', 'ring-2', 'ring-danger');
                    } else {
                        indicator.classList.add('bg-elevated', 'text-muted', 'ring-1', 'ring-subtle');
                    }
                }

                item.querySelector('[data-step-check]')?.classList.toggle('hidden', status !== 'complete');
                item.querySelector('[data-step-error-icon]')?.classList.toggle('hidden', status !== 'error');
                item.querySelector('[data-step-num]')?.classList.toggle('hidden', status === 'complete' || status === 'error');

                const connector = item.querySelector('[data-step-connector]');
                if (connector) {
                    connector.classList.remove('bg-accent', 'bg-subtle');
                    connector.classList.add(status === 'complete' ? 'bg-accent' : 'bg-subtle');
                }
            }

            if (!isChevron && !isIconBar) {
                item.querySelectorAll('[data-step-title]').forEach((titleEl) => {
                    titleEl.classList.remove('text-primary', 'text-secondary', 'text-muted');
                    titleEl.classList.add(status === 'upcoming' ? (isDetailed ? 'text-secondary' : 'text-muted') : 'text-primary');
                });
            }

            if (shouldAnimate) {
                if (stepNum === this.current) {
                    const targetEl = item.querySelector('[data-step-indicator], [data-step-bar-dot], [data-step-detailed-dot], [data-step-chevron], [data-step-card]');
                    if (targetEl) {
                        const kf = isChevron || isCards ? { scale: [0.985, 1.015, 1] } : { scale: [0.8, 1.12, 1] };
                        const a = animate(targetEl, kf, { duration: 0.34, ease: [0.16, 1, 0.3, 1] });
                        a.finished?.then?.(() => {
                            if (targetEl.isConnected) targetEl.style.transform = '';
                        }).catch?.(() => {});
                    }
                    const activeBar = item.querySelector('[data-step-bar]');
                    if (activeBar && direction === 'next') {
                        activeBar.style.transformOrigin = 'left center';
                        const b = animate(activeBar, { scaleX: [0, 1] }, { duration: 0.32, ease: [0.16, 1, 0.3, 1] });
                        b.finished?.then?.(() => {
                            if (activeBar.isConnected) activeBar.style.transform = '';
                        }).catch?.(() => {});
                    }
                } else if (stepNum === previousStep && status === 'complete') {
                    const checkEl = item.querySelector('[data-step-check]');
                    if (checkEl) {
                        const c = animate(checkEl, { scale: [0.5, 1.15, 1] }, { duration: 0.3, ease: [0.16, 1, 0.3, 1] });
                        c.finished?.then?.(() => {
                            if (checkEl.isConnected) checkEl.style.transform = '';
                        }).catch?.(() => {});
                    }
                    const conn = item.querySelector('[data-step-connector]');
                    if (conn && direction === 'next') {
                        conn.style.transformOrigin = isVertical ? 'top center' : 'left center';
                        const l = animate(conn, isVertical ? { scaleY: [0, 1] } : { scaleX: [0, 1] }, { duration: 0.32, ease: [0.16, 1, 0.3, 1] });
                        l.finished?.then?.(() => {
                            if (conn.isConnected) conn.style.transform = '';
                        }).catch?.(() => {});
                    }
                }
            }
        });

        this.panels.forEach((panel) => {
            const stepNum = Number.parseInt(panel.dataset.step || '0', 10);
            const active = stepNum === this.current;
            panel.hidden = !active;

            if (active && animatePanel && !prefersReducedMotion()) {
                this.panelAnim?.stop?.();
                const xFrom = direction === 'next' ? 14 : -14;
                this.panelAnim = animate(
                    panel,
                    { opacity: [0.001, 1], x: [xFrom, 0] },
                    { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
                );
                this.panelAnim.finished?.then?.(() => {
                    if (panel.isConnected) panel.style.transform = '';
                }).catch?.(() => {});
            }
        });
    }

    getState() {
        return { current: this.current, total: this.total };
    }

    on(event, handler) {
        if ((event === 'before-change' || event === 'lazy-steps-before-change') && typeof handler === 'function') {
            this.beforeChangeGuards.add(handler);
            return () => this.beforeChangeGuards.delete(handler);
        }
        return super.on(event, handler);
    }

    off(event, handler) {
        if (event === 'before-change' || event === 'lazy-steps-before-change') {
            if (handler) {
                this.beforeChangeGuards.delete(handler);
            } else {
                this.beforeChangeGuards.clear();
            }
            return;
        }
        super.off(event, handler);
    }

    destroy() {
        this.element.removeEventListener('click', this.handleClick);
        this.beforeChangeGuards.clear();
        this.panelAnim?.stop?.();
        this.shakeAnim?.stop?.();
        activeSteps.delete(this);
    }
}

function initAllSteps(root = document) {
    root.querySelectorAll('[data-lazy-steps]').forEach((el) => {
        if (!StepsComponent.getInstance(el)) {
            new StepsComponent(el);
        }
    });
}

function destroyAllSteps() {
    Array.from(activeSteps).forEach((inst) => {
        inst.destroy();
        inst.dispose();
    });
}

function resolveSteps(target) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    return el ? StepsComponent.getOrCreateInstance(el) : null;
}

window.LazySteps = {
    get: resolveSteps,
    init: initAllSteps,
    destroy: destroyAllSteps,
};

const offNavigate = LazyUI.onNavigate(destroyAllSteps);
const onNavigated = () => initAllSteps(document);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onNavigated, { once: true });
} else {
    initAllSteps(document);
}
document.addEventListener('livewire:navigated', onNavigated);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllSteps();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', onNavigated);
        document.removeEventListener('livewire:navigated', onNavigated);
    });
}
