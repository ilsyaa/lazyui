import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion, spring } from '../core/index.js';

const activeStats = new Set();

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];
const EASE_OUT_QUART = [0.22, 1, 0.36, 1];

const ARROW_UP_SVG =
    '<svg data-lazy-stat-arrow class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 17 10-10"/><path d="M7 7h10v10"/></svg>';
const ARROW_DOWN_SVG =
    '<svg data-lazy-stat-arrow class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 7 10 10"/><path d="M17 7v10H7"/></svg>';

const PULSE_CLASSES = ['bg-success', 'bg-danger', 'bg-accent'];

function parseNumericDisplay(raw) {
    const str = String(raw ?? '').trim();
    const match = str.match(/^([^\d\-+]*?)([\-+]?[\d,]+(?:\.\d+)?)(.*)$/);
    if (!match) {
        return null;
    }

    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const hasComma = numStr.includes(',');
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    const number = Number.parseFloat(numStr.replace(/,/g, ''));

    if (!Number.isFinite(number)) {
        return null;
    }

    return { prefix, number, decimals, hasComma, suffix };
}

function formatNumericDisplay(val, template) {
    const fixed = val.toFixed(template.decimals);
    const [intPart, decPart] = fixed.split('.');
    const formattedInt = template.hasComma ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : intPart;
    return `${template.prefix}${formattedInt}${decPart !== undefined ? `.${decPart}` : ''}${template.suffix}`;
}

function detectTrend(delta, explicitTrend = null) {
    if (explicitTrend) return explicitTrend;
    const trimmed = String(delta || '').trim();
    if (trimmed.startsWith('+')) return 'up';
    if (trimmed.startsWith('-')) return 'down';
    return 'neutral';
}

function isInViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
}

class StatComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.stat';
    static EVENT_PREFIX = 'lazy-stat-';

    constructor(element) {
        super(element);
        this.valueAnim = null;
        this.valueMotionAnim = null;
        this.tickBounceAnim = null;
        this.enterAnim = null;
        this.iconAnim = null;
        this.deltaAnim = null;
        this.arrowAnim = null;
        this.descAnim = null;
        this.labelAnim = null;
        this.pulseAnim = null;
        this.observer = null;
        this.pendingFrame = null;
        this.hasAnimated = false;
        this.targetTemplate = parseNumericDisplay(this.element.querySelector('[data-lazy-stat-value]')?.textContent);
        this.currentNumber = this.targetTemplate ? this.targetTemplate.number : null;
        activeStats.add(this);
    }

    readCurrentNumber() {
        const valueEl = this.element.querySelector('[data-lazy-stat-value]');
        const parsed = parseNumericDisplay(valueEl?.textContent);
        return parsed ? parsed.number : null;
    }

    observeAndAnimate(staggerIndex = 0) {
        this.disconnectObserver();

        if (isInViewport(this.element) || !('IntersectionObserver' in window)) {
            this.pendingFrame = requestAnimationFrame(() => {
                this.pendingFrame = null;
                if (!this.element.isConnected || this.hasAnimated) return;
                this.animateEntrance(staggerIndex);
            });
            return;
        }

        this.observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    this.disconnectObserver();
                    this.pendingFrame = requestAnimationFrame(() => {
                        this.pendingFrame = null;
                        if (!this.element.isConnected || this.hasAnimated) return;
                        this.animateEntrance(staggerIndex);
                    });
                }
            },
            { threshold: 0.12, rootMargin: '0px 0px -24px 0px' },
        );
        this.observer.observe(this.element);
    }

    disconnectObserver() {
        if (this.pendingFrame !== null) {
            cancelAnimationFrame(this.pendingFrame);
            this.pendingFrame = null;
        }
        this.observer?.disconnect();
        this.observer = null;
    }

    animateEntrance(index = 0) {
        this.hasAnimated = true;
        if (prefersReducedMotion()) return;

        const baseDelay = Math.min(index * 0.065, 0.26);

        if (this.element.dataset.animate !== 'false') {
            this.enterAnim?.stop?.();
            this.enterAnim = animate(
                this.element,
                { opacity: [0.001, 1], y: [14, 0], scale: [0.975, 1] },
                { duration: 0.48, delay: baseDelay, ease: EASE_OUT_EXPO },
            );

            const iconEl = this.element.querySelector('[data-lazy-stat-icon]');
            if (iconEl) {
                this.iconAnim?.stop?.();
                this.iconAnim = animate(
                    iconEl,
                    { opacity: [0, 1], scale: [0.76, 1], rotate: [-8, 0] },
                    { type: spring, stiffness: 380, damping: 22, delay: baseDelay + 0.08 },
                );
            }

            const deltaEl = this.element.querySelector('[data-lazy-stat-delta]');
            if (deltaEl) {
                this.deltaAnim?.stop?.();
                this.deltaAnim = animate(
                    deltaEl,
                    { opacity: [0, 1], y: [6, 0], scale: [0.92, 1] },
                    { duration: 0.36, delay: baseDelay + 0.14, ease: EASE_OUT_EXPO },
                );

                const arrowEl = deltaEl.querySelector('[data-lazy-stat-arrow]');
                if (arrowEl) {
                    const trend = deltaEl.dataset.trend;
                    this.animateArrow(arrowEl, trend, baseDelay + 0.2);
                }
            }

            const descEl = this.element.querySelector('[data-lazy-stat-desc]');
            if (descEl) {
                this.descAnim?.stop?.();
                this.descAnim = animate(
                    descEl,
                    { opacity: [0, 1], y: [4, 0] },
                    { duration: 0.34, delay: baseDelay + 0.19, ease: EASE_OUT_QUART },
                );
            }
        }

        if (this.element.dataset.countUp !== 'false') {
            const valueEl = this.element.querySelector('[data-lazy-stat-value]');
            const parsed = this.targetTemplate || parseNumericDisplay(valueEl?.textContent);
            if (valueEl && parsed) {
                this.animateValueTo(0, parsed, {
                    duration: 0.95,
                    delay: baseDelay + 0.05,
                    direction: 'up',
                });
            }
        }
    }

    animateArrow(arrowEl, trend, delay = 0) {
        if (!arrowEl || prefersReducedMotion()) return;
        this.arrowAnim?.stop?.();
        const yFrom = trend === 'down' ? -4 : 4;
        this.arrowAnim = animate(
            arrowEl,
            { opacity: [0.2, 1], x: [-3, 0], y: [yFrom, 0] },
            { duration: 0.34, delay, ease: EASE_OUT_EXPO },
        );
    }

    pulseEdge(trend = 'neutral') {
        if (prefersReducedMotion()) return;
        const pulseEl = this.element.querySelector('[data-lazy-stat-pulse]');
        if (!pulseEl) return;

        pulseEl.classList.remove(...PULSE_CLASSES);
        if (trend === 'up') {
            pulseEl.classList.add('bg-success');
        } else if (trend === 'down') {
            pulseEl.classList.add('bg-danger');
        } else {
            pulseEl.classList.add('bg-accent');
        }

        this.pulseAnim?.stop?.();
        this.pulseAnim = animate(
            pulseEl,
            { scaleX: [0, 1, 1], opacity: [0, 0.85, 0] },
            { duration: 0.72, times: [0, 0.45, 1], ease: EASE_OUT_EXPO },
        );
    }

    animateValueTo(fromNumber, targetTemplate, { duration = 0.75, delay = 0, direction = 'neutral', bounce = false } = {}) {
        const valueEl = this.element.querySelector('[data-lazy-stat-value]');
        if (!valueEl) return;

        this.valueAnim?.stop?.();
        this.valueMotionAnim?.stop?.();
        this.tickBounceAnim?.stop?.();
        this.targetTemplate = targetTemplate;
        this.currentNumber = targetTemplate.number;

        if (prefersReducedMotion()) {
            valueEl.textContent = formatNumericDisplay(targetTemplate.number, targetTemplate);
            return;
        }

        const start = Number.isFinite(fromNumber) ? fromNumber : 0;
        if (delay > 0 && start === 0) {
            valueEl.textContent = formatNumericDisplay(0, targetTemplate);
        }

        valueEl.style.transformOrigin = 'left center';
        const yOffset = direction === 'down' ? -6 : direction === 'up' ? 6 : 4;
        this.valueMotionAnim = animate(
            valueEl,
            { y: [yOffset, 0], opacity: [0.6, 1] },
            { duration: 0.36, delay, ease: EASE_OUT_EXPO },
        );

        let lastText = valueEl.textContent;
        let lastPulseAt = 0;

        this.valueAnim = animate(start, targetTemplate.number, {
            duration,
            delay,
            ease: EASE_OUT_EXPO,
            onUpdate: (latest) => {
                const nextText = formatNumericDisplay(latest, targetTemplate);
                if (nextText === lastText) return;
                lastText = nextText;
                valueEl.textContent = nextText;

                const now = performance.now();
                if (now - lastPulseAt >= 95) {
                    lastPulseAt = now;
                    this.tickBounceAnim?.stop?.();
                    this.tickBounceAnim = animate(
                        valueEl,
                        { scale: [1, bounce ? 1.075 : 1.045, 1] },
                        { duration: 0.14, ease: EASE_OUT_EXPO },
                    );
                }
            },
            onComplete: () => {
                valueEl.textContent = formatNumericDisplay(targetTemplate.number, targetTemplate);
                this.tickBounceAnim?.stop?.();
                this.tickBounceAnim = animate(
                    valueEl,
                    { scale: [1, bounce ? 1.09 : 1.04, 0.985, 1] },
                    { duration: 0.32, times: [0, 0.35, 0.7, 1], ease: EASE_OUT_EXPO },
                );
            },
        });
    }

    update(payload = {}) {
        let inferredTrend = payload.trend ?? null;

        if (payload.label !== undefined) {
            const labelEl = this.element.querySelector('[data-lazy-stat-label]');
            if (labelEl && labelEl.textContent !== String(payload.label)) {
                labelEl.textContent = String(payload.label);
                if (!prefersReducedMotion()) {
                    this.labelAnim?.stop?.();
                    this.labelAnim = animate(labelEl, { opacity: [0.35, 1] }, { duration: 0.24, ease: EASE_OUT_QUART });
                }
            }
        }

        if (payload.value !== undefined) {
            const valueEl = this.element.querySelector('[data-lazy-stat-value]');
            if (valueEl) {
                const parsed = parseNumericDisplay(payload.value);
                if (parsed) {
                    const prev = this.currentNumber ?? this.readCurrentNumber() ?? 0;
                    const dir = parsed.number > prev ? 'up' : parsed.number < prev ? 'down' : 'neutral';
                    if (!inferredTrend && dir !== 'neutral') {
                        inferredTrend = dir;
                    }
                    this.animateValueTo(prev, parsed, { duration: 0.75, direction: dir, bounce: true });
                } else {
                    valueEl.textContent = String(payload.value);
                    if (!prefersReducedMotion()) {
                        valueEl.style.transformOrigin = 'left center';
                        this.valueMotionAnim?.stop?.();
                        this.valueMotionAnim = animate(
                            valueEl,
                            { scale: [1, 1.09, 0.98, 1], y: [5, 0], opacity: [0.65, 1, 1, 1] },
                            { duration: 0.52, times: [0, 0.32, 0.68, 1], ease: EASE_OUT_EXPO },
                        );
                    }
                }
            }
        }

        if (payload.delta !== undefined || payload.trend !== undefined) {
            const deltaEl = this.element.querySelector('[data-lazy-stat-delta]');
            if (deltaEl) {
                const textEl = deltaEl.querySelector('[data-lazy-stat-delta-text]');
                const nextDelta = payload.delta !== undefined ? String(payload.delta) : textEl?.textContent || '';
                const nextTrend = detectTrend(nextDelta, payload.trend ?? null);
                inferredTrend = nextTrend;

                if (textEl) textEl.textContent = nextDelta;

                deltaEl.dataset.trend = nextTrend;
                deltaEl.classList.remove('bg-success/12', 'text-success', 'bg-danger/12', 'text-danger', 'bg-elevated', 'text-secondary');
                if (nextTrend === 'up') {
                    deltaEl.classList.add('bg-success/12', 'text-success');
                } else if (nextTrend === 'down') {
                    deltaEl.classList.add('bg-danger/12', 'text-danger');
                } else {
                    deltaEl.classList.add('bg-elevated', 'text-secondary');
                }

                deltaEl.querySelector('[data-lazy-stat-arrow]')?.remove();
                if (nextTrend === 'up' || nextTrend === 'down') {
                    deltaEl.insertAdjacentHTML('afterbegin', nextTrend === 'up' ? ARROW_UP_SVG : ARROW_DOWN_SVG);
                }

                if (!prefersReducedMotion()) {
                    const yFrom = nextTrend === 'down' ? -4 : 4;
                    this.deltaAnim?.stop?.();
                    this.deltaAnim = animate(
                        deltaEl,
                        { scale: [0.88, 1.05, 1], y: [yFrom, 0] },
                        { duration: 0.34, ease: EASE_OUT_EXPO },
                    );
                    this.animateArrow(deltaEl.querySelector('[data-lazy-stat-arrow]'), nextTrend, 0.04);
                }
            }
        }

        if (payload.description !== undefined) {
            const descEl = this.element.querySelector('[data-lazy-stat-desc]');
            if (descEl && descEl.textContent !== String(payload.description)) {
                descEl.textContent = String(payload.description);
                if (!prefersReducedMotion()) {
                    this.descAnim?.stop?.();
                    this.descAnim = animate(
                        descEl,
                        { opacity: [0.25, 1], y: [3, 0] },
                        { duration: 0.26, ease: EASE_OUT_QUART },
                    );
                }
            }
        }

        const iconEl = this.element.querySelector('[data-lazy-stat-icon]');
        if (iconEl && !prefersReducedMotion()) {
            this.iconAnim?.stop?.();
            this.iconAnim = animate(
                iconEl,
                { scale: [1, 1.1, 1] },
                { duration: 0.32, ease: EASE_OUT_EXPO },
            );
        }

        this.pulseEdge(inferredTrend || 'neutral');

        this.emit('lazy-stat-update', {
            id: this.element.id || null,
            value: this.element.querySelector('[data-lazy-stat-value]')?.textContent?.trim() ?? null,
            delta: this.element.querySelector('[data-lazy-stat-delta-text]')?.textContent?.trim() ?? null,
        });
    }

    setValue(value) {
        this.update({ value });
    }

    animate() {
        this.animateEntrance(0);
    }

    getData() {
        return {
            value: this.element.querySelector('[data-lazy-stat-value]')?.textContent?.trim() ?? null,
            delta: this.element.querySelector('[data-lazy-stat-delta-text]')?.textContent?.trim() ?? null,
            trend: this.element.querySelector('[data-lazy-stat-delta]')?.dataset.trend ?? null,
        };
    }

    destroy() {
        this.disconnectObserver();
        this.valueAnim?.stop?.();
        this.valueMotionAnim?.stop?.();
        this.tickBounceAnim?.stop?.();
        this.enterAnim?.stop?.();
        this.iconAnim?.stop?.();
        this.deltaAnim?.stop?.();
        this.arrowAnim?.stop?.();
        this.descAnim?.stop?.();
        this.labelAnim?.stop?.();
        this.pulseAnim?.stop?.();
        activeStats.delete(this);
    }
}

function initAllStats() {
    const groupCounters = new Map();

    document.querySelectorAll('[data-lazy-stat]').forEach((el) => {
        if (el.dataset.lazyStatInit === 'true') return;
        el.dataset.lazyStatInit = 'true';

        const parent = el.parentElement || document.body;
        const idx = groupCounters.get(parent) ?? 0;
        groupCounters.set(parent, idx + 1);

        StatComponent.getOrCreateInstance(el).observeAndAnimate(idx);
    });
}

function destroyAllStats() {
    Array.from(activeStats).forEach((inst) => {
        inst.destroy();
        inst.dispose();
    });
}

const offNavigate = LazyUI.onNavigate(destroyAllStats);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAllStats);
} else {
    initAllStats();
}
document.addEventListener('livewire:navigated', initAllStats);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllStats();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', initAllStats);
        document.removeEventListener('livewire:navigated', initAllStats);
    });
}

function resolveStat(target) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    return el ? StatComponent.getOrCreateInstance(el) : null;
}

window.LazyStat = {
    get: resolveStat,
    init: initAllStats,
    destroy: destroyAllStats,
};
