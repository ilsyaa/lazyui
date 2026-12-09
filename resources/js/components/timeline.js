// LazyUI Timeline Component — Choreographed Draw-Down & Staggered Reveal
import { animate, LazyBaseComponent, LazyUI, prefersReducedMotion, spring } from '../core/index.js';

const activeTimelines = new Set();
const EASE_OUT_EXPO = [0.16, 1, 0.3, 1];

function isInViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
}

class TimelineComponent extends LazyBaseComponent {
    static DATA_KEY = 'lazy.timeline';
    static EVENT_PREFIX = 'lazy-timeline-';

    constructor(element) {
        super(element);
        this.observer = null;
        this.pendingFrame = null;
        this.animations = [];
        this.hasAnimated = false;
        activeTimelines.add(this);

        if (element.dataset.animate !== 'false') {
            this.observeAndAnimate();
        }
    }

    observeAndAnimate() {
        this.disconnectObserver();

        if (isInViewport(this.element) || !('IntersectionObserver' in window)) {
            this.pendingFrame = requestAnimationFrame(() => {
                this.pendingFrame = null;
                if (!this.element.isConnected || this.hasAnimated) return;
                this.animateEntrance();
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
                        this.animateEntrance();
                    });
                }
            },
            { threshold: 0.1, rootMargin: '0px 0px -24px 0px' },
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

    stopAnimations() {
        this.animations.forEach((anim) => anim?.stop?.());
        this.animations = [];
    }

    animateEntrance() {
        this.hasAnimated = true;
        if (prefersReducedMotion()) return;

        this.stopAnimations();

        const items = Array.from(this.element.querySelectorAll(':scope > [data-timeline-item]'));
        items.forEach((item, index) => {
            const delay = Math.min(index * 0.085, 0.5);
            const marker = item.querySelector('[data-timeline-marker]');
            const line = item.querySelector('[data-timeline-line]');
            const content = item.querySelector('[data-timeline-content]');

            if (marker) {
                const anim = animate(
                    marker,
                    { opacity: [0.001, 1], scale: [0.55, 1] },
                    { type: spring, stiffness: 420, damping: 22, delay },
                );
                anim.finished?.then?.(() => {
                    if (marker.isConnected) marker.style.transform = '';
                }).catch?.(() => {});
                this.animations.push(anim);
            }

            if (line && index < items.length - 1) {
                const anim = animate(
                    line,
                    { scaleY: [0, 1], opacity: [0.25, 1] },
                    { duration: 0.36, delay: delay + 0.06, ease: EASE_OUT_EXPO },
                );
                anim.finished?.then?.(() => {
                    if (line.isConnected) line.style.transform = '';
                }).catch?.(() => {});
                this.animations.push(anim);
            }

            if (content) {
                const anim = animate(
                    content,
                    { opacity: [0.001, 1], x: [10, 0] },
                    { duration: 0.42, delay: delay + 0.03, ease: EASE_OUT_EXPO },
                );
                anim.finished?.then?.(() => {
                    if (content.isConnected) content.style.transform = '';
                }).catch?.(() => {});
                this.animations.push(anim);
            }
        });
    }

    animate() {
        this.animateEntrance();
    }

    destroy() {
        this.disconnectObserver();
        this.stopAnimations();
        activeTimelines.delete(this);
    }
}

function initAllTimelines(root = document) {
    root.querySelectorAll('[data-lazy-timeline]').forEach((el) => {
        if (!TimelineComponent.getInstance(el)) {
            new TimelineComponent(el);
        }
    });
}

function destroyAllTimelines() {
    Array.from(activeTimelines).forEach((inst) => {
        inst.destroy();
        inst.dispose();
    });
}

function resolveTimeline(target) {
    const el = typeof target === 'string' ? document.getElementById(target) : target;
    return el ? TimelineComponent.getOrCreateInstance(el) : null;
}

window.LazyTimeline = {
    get: resolveTimeline,
    init: initAllTimelines,
    destroy: destroyAllTimelines,
};

const offNavigate = LazyUI.onNavigate(destroyAllTimelines);
const onNavigated = () => initAllTimelines(document);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onNavigated, { once: true });
} else {
    initAllTimelines(document);
}
document.addEventListener('livewire:navigated', onNavigated);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroyAllTimelines();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', onNavigated);
        document.removeEventListener('livewire:navigated', onNavigated);
    });
}
