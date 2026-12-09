// LazyUI Floating Overlay Scrollbar (Zero-dependency, auto-hide, pointer-drag, wire:navigate safe)
import { LazyBaseComponent } from './base-component.js';

const HIDE_DELAY = 900;
const MIN_THUMB_HEIGHT = 28;
const TRACK_PADDING = 4;

export class LazyScrollbar extends LazyBaseComponent {
    static DATA_KEY = 'lazy.scrollbar';
    static NAME = 'scrollbar';

    constructor(element) {
        super(element);
        this.init();
    }

    init() {
        const el = this.element;
        if (el.dataset.lazyScrollInit === 'true') return;
        el.dataset.lazyScrollInit = 'true';

        this.hideTimer = null;
        this.isHovered = false;
        this.isDragging = false;
        this.dragStartY = 0;
        this.dragStartScrollTop = 0;

        this.track = document.createElement('div');
        this.track.className = 'lazy-scroll-track';
        this.track.setAttribute('aria-hidden', 'true');

        this.thumb = document.createElement('div');
        this.thumb.className = 'lazy-scroll-thumb';
        this.track.appendChild(this.thumb);
        el.prepend(this.track);

        this.onScroll = () => {
            this.update();
            this.reveal();
        };
        this.onMouseEnter = () => {
            this.isHovered = true;
            this.update();
            this.reveal();
        };
        this.onMouseLeave = () => {
            this.isHovered = false;
            this.scheduleHide();
        };
        this.onPointerDown = (e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            this.isDragging = true;
            this.dragStartY = e.clientY;
            this.dragStartScrollTop = el.scrollTop;
            this.thumb.setAttribute('data-dragging', 'true');
            this.thumb.setPointerCapture(e.pointerId);
            clearTimeout(this.hideTimer);
        };
        this.onPointerMove = (e) => {
            if (!this.isDragging) return;
            const maxScroll = el.scrollHeight - el.clientHeight;
            const trackRange = Math.max(1, el.clientHeight - TRACK_PADDING * 2 - this.thumbHeight);
            const deltaY = e.clientY - this.dragStartY;
            el.scrollTop = this.dragStartScrollTop + (deltaY / trackRange) * maxScroll;
        };
        this.onPointerUp = (e) => {
            if (!this.isDragging) return;
            this.isDragging = false;
            this.thumb.removeAttribute('data-dragging');
            if (this.thumb.hasPointerCapture(e.pointerId)) {
                this.thumb.releasePointerCapture(e.pointerId);
            }
            this.scheduleHide();
        };

        el.addEventListener('scroll', this.onScroll, { passive: true });
        el.addEventListener('mouseenter', this.onMouseEnter);
        el.addEventListener('mouseleave', this.onMouseLeave);
        this.thumb.addEventListener('pointerdown', this.onPointerDown);
        this.thumb.addEventListener('pointermove', this.onPointerMove);
        this.thumb.addEventListener('pointerup', this.onPointerUp);
        this.thumb.addEventListener('pointercancel', this.onPointerUp);

        this.resizeObserver = new ResizeObserver(() => this.update());
        this.resizeObserver.observe(el);

        this.mutationObserver = new MutationObserver(() => this.update());
        this.mutationObserver.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });

        this.update();
    }

    update() {
        const el = this.element;
        const { scrollHeight, clientHeight, scrollTop } = el;
        const maxScroll = scrollHeight - clientHeight;

        if (maxScroll <= 1 || clientHeight === 0) {
            this.thumb.style.height = '0px';
            this.thumb.removeAttribute('data-visible');
            return;
        }

        const trackHeight = Math.max(MIN_THUMB_HEIGHT, clientHeight - TRACK_PADDING * 2);
        const ratio = clientHeight / scrollHeight;
        this.thumbHeight = Math.min(trackHeight, Math.max(MIN_THUMB_HEIGHT, Math.round(trackHeight * ratio)));
        const maxThumbTop = trackHeight - this.thumbHeight;
        const thumbTop = TRACK_PADDING + (scrollTop / maxScroll) * maxThumbTop;
        const pr = parseFloat(window.getComputedStyle(el).paddingRight) || 0;

        this.thumb.style.right = pr >= 6 ? `${-(pr - 4)}px` : '2px';
        this.thumb.style.height = `${this.thumbHeight}px`;
        this.thumb.style.transform = `translate3d(0, ${thumbTop}px, 0)`;
    }

    reveal() {
        const el = this.element;
        if (el.scrollHeight - el.clientHeight <= 1) return;
        this.thumb.setAttribute('data-visible', 'true');
        this.scheduleHide();
    }

    scheduleHide() {
        clearTimeout(this.hideTimer);
        if (this.isHovered || this.isDragging) return;
        this.hideTimer = setTimeout(() => {
            if (!this.isHovered && !this.isDragging) {
                this.thumb.removeAttribute('data-visible');
            }
        }, HIDE_DELAY);
    }

    dispose() {
        clearTimeout(this.hideTimer);
        this.resizeObserver?.disconnect();
        this.mutationObserver?.disconnect();
        this.track?.remove();
        delete this.element.dataset.lazyScrollInit;
        super.dispose();
    }
}

export function initScrollbars(root = document) {
    root.querySelectorAll('[data-lazy-scroll]').forEach((el) => {
        LazyScrollbar.getOrCreateInstance(el);
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initScrollbars());
} else {
    initScrollbars();
}

document.addEventListener('livewire:navigated', () => initScrollbars());

export const scrollbar = {
    init: initScrollbars,
    getInstance: (el) => LazyScrollbar.getInstance(el),
    refresh(el) {
        const instance = LazyScrollbar.getInstance(el);
        instance?.update();
    },
};
