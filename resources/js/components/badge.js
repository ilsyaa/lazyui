// LazyUI Badge Removable Helper (Smooth Motion Exit)
import { animate, LazyUI, prefersReducedMotion } from '../core/index.js';

LazyUI.on('click', '[data-lazy-badge-remove]', (btn) => {
    const badge = btn.closest('[data-lazy-badge]');
    if (!badge) return;

    const event = new CustomEvent('lazy-badge-remove', {
        bubbles: true,
        cancelable: true,
        detail: { badge },
    });

    if (!badge.dispatchEvent(event)) return;

    if (prefersReducedMotion()) {
        badge.remove();
        return;
    }

    animate(
        badge,
        { opacity: [1, 0], scale: [1, 0.85] },
        { duration: 0.14, ease: 'easeOut' },
    ).then(() => badge.remove());
});
