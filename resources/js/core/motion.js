// LazyUI Core Motion Utility (Extensible Presets, Modifiers, Stagger, Sequence, Scroll, Count-Up, and data-lazy-motion)
import { scroll as motionScroll } from 'motion';
import { animate, prefersReducedMotion, spring } from './animate.js';
import { onNavigate } from './navigate.js';

export const EASE = {
    outExpo: [0.16, 1, 0.3, 1],
    outQuart: [0.22, 1, 0.36, 1],
};

export const SPRING = {
    snappy: { type: spring, stiffness: 420, damping: 28 },
    popover: { type: spring, stiffness: 450, damping: 17, mass: 0.58 },
    bouncy: { type: spring, stiffness: 460, damping: 16 },
    soft: { type: spring, stiffness: 280, damping: 26 },
};

const PRESET_REGISTRY = new Map();

const BUILTIN_PRESETS = {
    'fade-in': () => ({
        keyframes: { opacity: [0.001, 1] },
        options: { duration: 0.42, ease: EASE.outExpo },
    }),
    'fade-up': ({ distance = 14 } = {}) => ({
        keyframes: { opacity: [0.001, 1], y: [distance, 0] },
        options: { duration: 0.48, ease: EASE.outExpo },
    }),
    'fade-down': ({ distance = 14 } = {}) => ({
        keyframes: { opacity: [0.001, 1], y: [-distance, 0] },
        options: { duration: 0.48, ease: EASE.outExpo },
    }),
    'slide-left': ({ distance = 36 } = {}) => ({
        keyframes: { opacity: [0.001, 1], x: [distance, 0] },
        options: { duration: 0.5, ease: EASE.outQuart },
    }),
    'slide-right': ({ distance = 36 } = {}) => ({
        keyframes: { opacity: [0.001, 1], x: [-distance, 0] },
        options: { duration: 0.5, ease: EASE.outQuart },
    }),
    'zoom-in': ({ scale = 0.92 } = {}) => ({
        keyframes: { opacity: [0.001, 1], scale: [scale, 1] },
        options: { duration: 0.44, ease: EASE.outExpo },
    }),
    'zoom-out': ({ scale = 1.08 } = {}) => ({
        keyframes: { opacity: [0.001, 1], scale: [scale, 1] },
        options: { duration: 0.44, ease: EASE.outExpo },
    }),
    'blur-in': ({ distance = 10 } = {}) => ({
        keyframes: { opacity: [0.001, 1], y: [distance, 0], filter: ['blur(8px)', 'blur(0px)'] },
        options: { duration: 0.56, ease: EASE.outExpo },
    }),
    'flip-up': ({ distance = 12 } = {}) => ({
        keyframes: { opacity: [0.001, 1], y: [distance, 0], rotateX: [16, 0] },
        options: { duration: 0.54, ease: EASE.outExpo },
    }),
    pop: ({ scale = 0.88 } = {}) => ({
        keyframes: { opacity: [0.001, 1], scale: [scale, 1] },
        options: { ...SPRING.bouncy },
    }),
    bounce: ({ scale = 1.09 } = {}) => ({
        keyframes: { scale: [1, scale, 0.97, 1] },
        options: { duration: 0.5, times: [0, 0.32, 0.68, 1], ease: EASE.outExpo },
    }),
    pulse: ({ scale = 1.045 } = {}) => ({
        keyframes: { scale: [1, scale, 1], opacity: [1, 0.82, 1] },
        options: { duration: 0.6, times: [0, 0.45, 1], ease: EASE.outQuart },
    }),
    shake: ({ distance = 6 } = {}) => ({
        keyframes: { x: [0, -distance, distance, -distance * 0.65, distance * 0.65, 0] },
        options: { duration: 0.42, ease: EASE.outQuart },
    }),
    wiggle: () => ({
        keyframes: { rotate: [0, -4, 4, -2.5, 2.5, 0] },
        options: { duration: 0.48, ease: EASE.outQuart },
    }),
    float: ({ distance = 6 } = {}) => ({
        keyframes: { y: [0, -distance, 0] },
        options: { duration: 2.2, ease: 'easeInOut', repeat: Infinity },
    }),
};

Object.entries(BUILTIN_PRESETS).forEach(([name, builder]) => {
    PRESET_REGISTRY.set(name, builder);
});

const PRESET_ALIASES = {
    fadeIn: 'fade-in',
    fadeUp: 'fade-up',
    fadeDown: 'fade-down',
    slideLeft: 'slide-left',
    slideRight: 'slide-right',
    zoomIn: 'zoom-in',
    zoomOut: 'zoom-out',
    blurIn: 'blur-in',
    flipUp: 'flip-up',
    popIn: 'pop',
};

const activeCleanups = new Set();
const activeObservers = new Set();
const activeAnimations = new Set();
const elementAnims = new WeakMap();

function resolveElements(target) {
    if (!target) return [];
    if (typeof target === 'string') return Array.from(document.querySelectorAll(target));
    if (target instanceof Element) return [target];
    if (typeof target[Symbol.iterator] === 'function') {
        return Array.from(target).filter((el) => el instanceof Element);
    }
    return [];
}

function resolveElement(target) {
    return resolveElements(target)[0] || null;
}

function isInViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
}

function parseNumericDisplay(raw) {
    const str = String(raw ?? '').trim();
    const match = str.match(/^([^\d\-+]*?)([\-+]?[\d,]+(?:\.\d+)?)(.*)$/);
    if (!match) return null;

    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const hasComma = numStr.includes(',');
    const decimals = numStr.includes('.') ? numStr.split('.')[1].length : 0;
    const number = Number.parseFloat(numStr.replace(/,/g, ''));

    if (!Number.isFinite(number)) return null;
    return { prefix, number, decimals, hasComma, suffix };
}

function formatNumericDisplay(val, template) {
    const fixed = val.toFixed(template.decimals);
    const [intPart, decPart] = fixed.split('.');
    const formattedInt = template.hasComma ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : intPart;
    return `${template.prefix}${formattedInt}${decPart !== undefined ? `.${decPart}` : ''}${template.suffix}`;
}

function parseNumberAttr(value, fallback) {
    if (value === undefined || value === null || value === '') return fallback;
    const n = Number.parseFloat(value);
    return Number.isFinite(n) ? n : fallback;
}

function parseRepeat(value) {
    if (value === undefined || value === null || value === '' || value === 'none' || value === 'false') {
        return undefined;
    }
    if (value === Infinity || value === 'infinite' || value === 'Infinity') {
        return Infinity;
    }
    const n = Number.parseInt(String(value), 10);
    return Number.isFinite(n) && n > 0 ? n : undefined;
}

function resolveEaseOptions(easeInput) {
    if (!easeInput) return null;
    if (typeof easeInput === 'string') {
        if (SPRING[easeInput]) {
            return { ...SPRING[easeInput], _isSpring: true };
        }
        if (EASE[easeInput]) {
            return { ease: EASE[easeInput], _isSpring: false };
        }
        return { ease: easeInput, _isSpring: false };
    }
    return { ease: easeInput, _isSpring: false };
}

function attachCollectionHelpers(controls) {
    controls.finished = Promise.all(controls.map((c) => c?.finished).filter(Boolean));
    controls.stop = () => {
        controls.forEach((c) => c?.stop?.());
    };
    return controls;
}

function observeInfiniteVisibility(el, anim) {
    if (!('IntersectionObserver' in window) || !el || !anim) return;

    const observer = new IntersectionObserver(
        (entries) => {
            const visible = entries.some((entry) => entry.isIntersecting);
            if (visible) {
                anim.play?.();
            } else {
                anim.pause?.();
            }
        },
        { threshold: 0 },
    );

    observer.observe(el);
    activeObservers.add(observer);

    const stopOriginal = anim.stop?.bind(anim);
    if (stopOriginal) {
        anim.stop = () => {
            observer.disconnect();
            activeObservers.delete(observer);
            stopOriginal();
        };
    }
}

function play(target, keyframes, options = {}) {
    const els = resolveElements(target);
    if (els.length === 0 || !keyframes) {
        return attachCollectionHelpers([]);
    }

    const { keepTransform = false, ease, repeat, ...rest } = options;
    const parsedRepeat = parseRepeat(repeat);
    const easeSpec = resolveEaseOptions(ease);

    const finalOptions = { ...rest };
    if (easeSpec) {
        const { _isSpring, ...easeProps } = easeSpec;
        if (_isSpring && parsedRepeat !== Infinity) {
            delete finalOptions.ease;
            delete finalOptions.duration;
            Object.assign(finalOptions, easeProps);
        } else if (!_isSpring) {
            delete finalOptions.type;
            delete finalOptions.stiffness;
            delete finalOptions.damping;
            delete finalOptions.mass;
            Object.assign(finalOptions, easeProps);
        }
    }

    if (parsedRepeat !== undefined) {
        finalOptions.repeat = parsedRepeat;
        if (finalOptions.type === spring) {
            delete finalOptions.type;
            delete finalOptions.stiffness;
            delete finalOptions.damping;
            delete finalOptions.mass;
            finalOptions.duration = finalOptions.duration ?? 0.6;
            finalOptions.ease = finalOptions.ease ?? EASE.outQuart;
        }
    }

    const controls = els.map((el) => {
        const prev = elementAnims.get(el);
        prev?.stop?.();

        let cancelled = false;
        const anim = animate(el, keyframes, finalOptions);
        if (!anim) return null;

        const origStop = anim.stop?.bind(anim);
        if (origStop) {
            anim.stop = () => {
                cancelled = true;
                activeAnimations.delete(anim);
                if (elementAnims.get(el) === anim) {
                    elementAnims.delete(el);
                }
                origStop();
            };
        }

        elementAnims.set(el, anim);
        activeAnimations.add(anim);

        if (finalOptions.repeat === Infinity) {
            observeInfiniteVisibility(el, anim);
        } else {
            anim.finished?.then?.(() => {
                activeAnimations.delete(anim);
                if (elementAnims.get(el) === anim) {
                    elementAnims.delete(el);
                }
                if (!cancelled && !keepTransform && el.isConnected) {
                    el.style.transform = '';
                    el.style.filter = '';
                }
            }).catch?.(() => {
                activeAnimations.delete(anim);
            });
        }

        return anim;
    }).filter(Boolean);

    return attachCollectionHelpers(controls);
}

function register(name, keyframesOrBuilder, defaultOptions = {}) {
    if (!name) return;
    if (typeof keyframesOrBuilder === 'function') {
        PRESET_REGISTRY.set(name, keyframesOrBuilder);
        return;
    }
    PRESET_REGISTRY.set(name, () => ({
        keyframes: keyframesOrBuilder,
        options: { ...defaultOptions },
    }));
}

function presets() {
    return Array.from(PRESET_REGISTRY.keys());
}

function runPreset(name, target, opts = {}) {
    const key = PRESET_ALIASES[name] || name;
    const builder = PRESET_REGISTRY.get(key);
    if (!builder) return attachCollectionHelpers([]);

    const { distance, scale, delay = 0, duration, ease, repeat, keepTransform, ...rest } = opts;
    const built = builder({
        ...(distance !== undefined ? { distance } : {}),
        ...(scale !== undefined ? { scale } : {}),
    });

    const mergedOptions = {
        ...built.options,
        ...(duration !== undefined ? { duration } : {}),
        ...(ease !== undefined ? { ease } : {}),
        ...(repeat !== undefined ? { repeat } : {}),
        ...(keepTransform !== undefined ? { keepTransform } : {}),
        delay,
        ...rest,
    };

    return play(target, built.keyframes, mergedOptions);
}

function onReveal(target, callback, { threshold = 0.1, rootMargin = '0px 0px -24px 0px', once = true } = {}) {
    const el = resolveElement(target);
    if (!el || typeof callback !== 'function') return () => {};

    let frameId = null;
    let observer = null;
    let done = false;

    const trigger = (entry) => {
        if (once && done) return;
        done = true;
        frameId = requestAnimationFrame(() => {
            frameId = null;
            if (!el.isConnected) return;
            callback(el, entry);
        });
    };

    const cleanup = () => {
        if (frameId !== null) {
            cancelAnimationFrame(frameId);
            frameId = null;
        }
        if (observer) {
            observer.disconnect();
            activeObservers.delete(observer);
            observer = null;
        }
        activeCleanups.delete(cleanup);
    };

    if (isInViewport(el) || !('IntersectionObserver' in window)) {
        trigger(null);
        activeCleanups.add(cleanup);
        return cleanup;
    }

    observer = new IntersectionObserver(
        (entries) => {
            const match = entries.find((entry) => entry.isIntersecting);
            if (!match) return;
            if (once) {
                observer?.disconnect();
                activeObservers.delete(observer);
                observer = null;
            }
            trigger(match);
        },
        { threshold, rootMargin },
    );

    observer.observe(el);
    activeObservers.add(observer);
    activeCleanups.add(cleanup);
    return cleanup;
}

function stagger(targets, presetOrFn = 'fade-up', { step = 0.06, delay = 0, ...opts } = {}) {
    const els = resolveElements(targets);
    if (els.length === 0) return attachCollectionHelpers([]);

    const controls = els.flatMap((el, index) => {
        const itemDelay = delay + Math.min(index * step, 0.45);
        if (typeof presetOrFn === 'function') {
            const res = presetOrFn(el, index, itemDelay);
            return Array.isArray(res) ? res : [res];
        }
        return runPreset(presetOrFn, el, { ...opts, delay: itemDelay });
    }).filter(Boolean);

    return attachCollectionHelpers(controls);
}

function sequence(steps = []) {
    let stopped = false;
    const running = [];

    const finished = (async () => {
        for (const step of steps) {
            if (stopped) break;
            const normalized = Array.isArray(step)
                ? { target: step[0], preset: step[1], options: step[2] || {} }
                : step;

            if (!normalized?.target) continue;

            let ctrl = null;
            if (normalized.keyframes) {
                ctrl = play(normalized.target, normalized.keyframes, normalized.options || {});
            } else if (normalized.preset === 'count') {
                const { from = 0, to, ...countOpts } = normalized.options || {};
                ctrl = countTo(normalized.target, from, to, countOpts);
            } else if (normalized.preset) {
                ctrl = runPreset(normalized.preset, normalized.target, normalized.options || {});
            }

            if (ctrl) {
                running.push(ctrl);
                if (normalized.wait !== false && ctrl.finished) {
                    try {
                        await ctrl.finished;
                    } catch {
                        // Ignore aborted step
                    }
                }
            }
        }
    })();

    return {
        finished,
        stop() {
            stopped = true;
            running.forEach((ctrl) => ctrl?.stop?.());
        },
    };
}

function scrollLinked(targetOrCallback, keyframesOrOptions, options = {}) {
    if (prefersReducedMotion()) return () => {};

    let cancel = null;
    if (typeof targetOrCallback === 'function') {
        cancel = motionScroll(targetOrCallback, keyframesOrOptions || {});
    } else {
        const els = resolveElements(targetOrCallback);
        if (els.length === 0 || !keyframesOrOptions) return () => {};
        const anim = animate(els, keyframesOrOptions, { ease: 'linear', ...(options.animate || {}) });
        cancel = motionScroll(anim, options);
    }

    const cleanup = () => {
        try {
            cancel?.();
        } catch {
            // Ignore scroll teardown error
        }
        activeCleanups.delete(cleanup);
    };
    activeCleanups.add(cleanup);
    return cleanup;
}

function countTo(
    target,
    from,
    to,
    { duration = 0.85, delay = 0, bounce = true, tickInterval = 95, format } = {},
) {
    const el = resolveElement(target);
    if (!el) return null;

    const rawTarget = to !== undefined ? to : el.dataset.motionTo ?? el.textContent;
    const template = parseNumericDisplay(rawTarget) || {
        prefix: '',
        number: Number.parseFloat(String(rawTarget ?? 0)) || 0,
        decimals: 0,
        hasComma: false,
        suffix: '',
    };

    const endVal = typeof to === 'number' ? to : template.number;
    const startParsed = from !== undefined ? parseNumericDisplay(from) : null;
    const startVal = typeof from === 'number' ? from : startParsed ? startParsed.number : 0;

    const formatVal = typeof format === 'function' ? format : (val) => formatNumericDisplay(val, template);

    if (prefersReducedMotion()) {
        el.textContent = formatVal(endVal);
        return null;
    }

    elementAnims.get(el)?.stop?.();

    if (delay > 0 && startVal === 0) {
        el.textContent = formatVal(0);
    }

    const align = getComputedStyle(el).textAlign;
    el.style.transformOrigin = align === 'center' ? 'center center' : align === 'right' || align === 'end' ? 'right center' : 'left center';

    let tickAnim = null;
    let lastText = el.textContent;
    let lastPulseAt = 0;

    const countAnim = animate(startVal, endVal, {
        duration,
        delay,
        ease: EASE.outExpo,
        onUpdate: (latest) => {
            const nextText = formatVal(latest);
            if (nextText === lastText) return;
            lastText = nextText;
            el.textContent = nextText;

            if (!bounce) return;
            const now = performance.now();
            if (now - lastPulseAt >= tickInterval) {
                lastPulseAt = now;
                tickAnim?.stop?.();
                tickAnim = animate(el, { scale: [1, 1.075, 1] }, { duration: 0.14, ease: EASE.outExpo });
            }
        },
        onComplete: () => {
            el.textContent = formatVal(endVal);
            if (bounce) {
                tickAnim?.stop?.();
                tickAnim = animate(
                    el,
                    { scale: [1, 1.09, 0.985, 1] },
                    { duration: 0.32, times: [0, 0.35, 0.7, 1], ease: EASE.outExpo },
                );
                tickAnim.finished?.then?.(() => {
                    if (el.isConnected) el.style.transform = '';
                }).catch?.(() => {});
            } else if (el.isConnected) {
                el.style.transform = '';
            }
        },
    });

    const origStop = countAnim.stop?.bind(countAnim);
    countAnim.stop = () => {
        tickAnim?.stop?.();
        activeAnimations.delete(countAnim);
        if (elementAnims.get(el) === countAnim) {
            elementAnims.delete(el);
        }
        origStop?.();
    };

    elementAnims.set(el, countAnim);
    activeAnimations.add(countAnim);
    countAnim.finished?.finally?.(() => {
        activeAnimations.delete(countAnim);
        if (elementAnims.get(el) === countAnim) {
            elementAnims.delete(el);
        }
    });

    return countAnim;
}

function readElementOptions(el) {
    return {
        delay: parseNumberAttr(el.dataset.motionDelay, 0),
        duration: parseNumberAttr(el.dataset.motionDuration, undefined),
        distance: parseNumberAttr(el.dataset.motionDistance, undefined),
        scale: parseNumberAttr(el.dataset.motionScale, undefined),
        ease: el.dataset.motionEase || undefined,
        repeat: parseRepeat(el.dataset.motionRepeat),
    };
}

function runElementMotion(el) {
    const preset = el.dataset.lazyMotion;
    if (!preset) return;

    const opts = readElementOptions(el);

    if (preset === 'count') {
        const from = el.dataset.motionFrom !== undefined ? parseNumberAttr(el.dataset.motionFrom, 0) : 0;
        const to = el.dataset.motionTo;
        const bounce = el.dataset.motionBounce !== 'false';
        countTo(el, from, to, {
            delay: opts.delay,
            ...(opts.duration !== undefined ? { duration: opts.duration } : {}),
            bounce,
        });
        return;
    }

    if (preset === 'custom' && el.dataset.motionKeyframes) {
        try {
            const keyframes = JSON.parse(el.dataset.motionKeyframes);
            play(el, keyframes, opts);
        } catch {
            // Ignore malformed JSON keyframes
        }
        return;
    }

    runPreset(preset, el, opts);
}

function bindTrigger(el, trigger, once, threshold, run) {
    if (trigger === 'scroll') {
        onReveal(el, run, { once, threshold });
        return;
    }

    if (trigger === 'hover' || trigger === 'click') {
        const eventName = trigger === 'hover' ? 'mouseenter' : 'click';
        const handler = () => run();
        el.addEventListener(eventName, handler, { once });
        activeCleanups.add(() => el.removeEventListener(eventName, handler));
        return;
    }

    requestAnimationFrame(() => {
        if (el.isConnected) run();
    });
}

function init(root = document) {
    if (!root?.querySelectorAll) return;

    root.querySelectorAll('[data-lazy-motion]').forEach((el) => {
        if (el.dataset.lazyMotionInit === 'true') return;
        el.dataset.lazyMotionInit = 'true';

        const trigger = el.dataset.motionTrigger || 'load';
        const once = el.dataset.motionOnce !== 'false';
        const threshold = parseNumberAttr(el.dataset.motionThreshold, 0.1);
        bindTrigger(el, trigger, once, threshold, () => runElementMotion(el));
    });

    root.querySelectorAll('[data-lazy-motion-stagger]').forEach((group) => {
        if (group.dataset.lazyMotionStaggerInit === 'true') return;
        group.dataset.lazyMotionStaggerInit = 'true';

        const preset = group.dataset.lazyMotionStagger || 'fade-up';
        const trigger = group.dataset.motionTrigger || 'load';
        const once = group.dataset.motionOnce !== 'false';
        const threshold = parseNumberAttr(group.dataset.motionThreshold, 0.1);
        const step = parseNumberAttr(group.dataset.motionStep, 0.06);
        const opts = readElementOptions(group);

        const runStagger = () => {
            const explicitItems = group.querySelectorAll(':scope > [data-motion-item]');
            const items = explicitItems.length > 0 ? explicitItems : group.children;
            stagger(items, preset, { ...opts, step });
        };

        bindTrigger(group, trigger, once, threshold, runStagger);
    });
}

function destroy() {
    for (const cleanup of Array.from(activeCleanups)) {
        try {
            cleanup();
        } catch {
            // Ignore cleanup errors
        }
    }
    activeCleanups.clear();

    for (const observer of activeObservers) {
        observer.disconnect();
    }
    activeObservers.clear();

    for (const anim of Array.from(activeAnimations)) {
        anim?.stop?.();
    }
    activeAnimations.clear();
}

export const LazyMotion = {
    EASE,
    SPRING,
    animate,
    fadeIn: (target, opts) => runPreset('fade-in', target, opts),
    fadeUp: (target, opts) => runPreset('fade-up', target, opts),
    fadeDown: (target, opts) => runPreset('fade-down', target, opts),
    slideLeft: (target, opts) => runPreset('slide-left', target, opts),
    slideRight: (target, opts) => runPreset('slide-right', target, opts),
    zoomIn: (target, opts) => runPreset('zoom-in', target, opts),
    zoomOut: (target, opts) => runPreset('zoom-out', target, opts),
    blurIn: (target, opts) => runPreset('blur-in', target, opts),
    flipUp: (target, opts) => runPreset('flip-up', target, opts),
    popIn: (target, opts) => runPreset('pop', target, opts),
    bounce: (target, opts) => runPreset('bounce', target, opts),
    pulse: (target, opts) => runPreset('pulse', target, opts),
    shake: (target, opts) => runPreset('shake', target, opts),
    wiggle: (target, opts) => runPreset('wiggle', target, opts),
    float: (target, opts) => runPreset('float', target, opts),
    preset: runPreset,
    presets,
    register,
    play,
    stagger,
    sequence,
    onReveal,
    scroll: scrollLinked,
    countTo,
    init,
    destroy,
};

window.LazyMotion = LazyMotion;

const offNavigate = onNavigate(destroy);
const onNavigated = () => init(document);

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onNavigated, { once: true });
} else {
    init(document);
}
document.addEventListener('livewire:navigated', onNavigated);

if (import.meta.hot) {
    import.meta.hot.dispose(() => {
        destroy();
        offNavigate?.();
        document.removeEventListener('DOMContentLoaded', onNavigated);
        document.removeEventListener('livewire:navigated', onNavigated);
    });
}
