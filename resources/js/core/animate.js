// LazyUI Animation Helper (powered by Motion spring physics + reduced-motion guard)
import { animate as motionAnimate, spring } from 'motion';

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Animate an element using Motion, automatically skipping motion when reduced-motion is preferred.
 */
export function animate(target, keyframes, options = {}) {
    if (prefersReducedMotion()) {
        return motionAnimate(target, keyframes, { ...options, duration: 0 });
    }

    return motionAnimate(target, keyframes, options);
}

export { spring };
