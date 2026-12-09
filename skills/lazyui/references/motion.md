# Core Motion Utility (`LazyMotion`)

Installed automatically by `php artisan lazy:install` into `resources/js/lazy/core/motion.js` (auto-loaded by `core/index.js`). Exposes `window.LazyMotion` and auto-initializes declarative `data-lazy-motion` attributes on `DOMContentLoaded` and `livewire:navigated`.

Built-in safeguards:
- Interrupt-safe per element (`WeakMap` stops any running animation on the same element before starting a new one).
- Cleans up inline `transform` and `filter` on completion (prevents stacking-context bugs with dropdowns/popovers).
- Auto-pauses `repeat: Infinity` animations when scrolled off-screen (`IntersectionObserver`).
- Respects `prefers-reduced-motion` and cleans up observers/animations/scroll listeners on `wire:navigate`.

## Built-In Presets

- **Entrance:** `fade-in`, `fade-up`, `fade-down`, `slide-left`, `slide-right`, `zoom-in`, `zoom-out`, `blur-in`, `flip-up`, `pop`
- **Attention & Continuous:** `bounce`, `pulse`, `shake`, `wiggle`, `float`
- **Numeric:** `count` (`countTo` with repeating tick bounce + settle bounce)
- **Custom:** `custom` (with `data-motion-keyframes`), or any custom preset registered via `LazyMotion.register(name, ...)`

## Declarative HTML Attributes

```html
<div
    data-lazy-motion="blur-in"
    data-motion-trigger="scroll"
    data-motion-distance="20"
    data-motion-ease="snappy"
    data-motion-threshold="0.2"
>
    Content
</div>

<div data-lazy-motion="custom" data-motion-keyframes='{"opacity":[0,1],"rotate":[-6,0]}'>
    Custom Keyframes
</div>

<span data-lazy-motion="count" data-motion-trigger="scroll">$48,290</span>

<div data-lazy-motion-stagger="fade-up" data-motion-trigger="scroll" data-motion-step="0.06">
    <div>Card 1</div>
    <div>Card 2</div>
</div>
```

- `data-lazy-motion`: preset name, `count`, `custom`, or custom registered preset
- `data-motion-trigger`: `load` (default), `scroll`, `hover`, `click`
- `data-motion-delay` / `data-motion-duration`: seconds
- `data-motion-distance`: pixel offset for directional presets
- `data-motion-scale`: starting/peak scale for `pop`, `zoom-in`, `zoom-out`, `bounce`, `pulse`
- `data-motion-ease`: `outExpo`, `outQuart`, `snappy`, `popover`, `bouncy`, `soft`
- `data-motion-repeat`: repeat count (e.g. `2`) or `infinite`
- `data-motion-threshold`: `IntersectionObserver` threshold (`0`–`1`, default `0.1`)
- `data-motion-once`: `'true'` (default) or `'false'`
- `data-motion-keyframes`: JSON keyframes object when `data-lazy-motion="custom"`
- `data-lazy-motion-stagger` + `data-motion-step`: sequential animation for direct children (or `:scope > [data-motion-item]`)
- `data-motion-from` / `data-motion-to` / `data-motion-bounce`: options for `count`

## JavaScript API (`window.LazyMotion`)

```js
// Presets (all return control arrays with .finished Promise & .stop())
await LazyMotion.fadeUp('#card', { distance: 20, ease: 'snappy' }).finished;
LazyMotion.blurIn('#heading');
LazyMotion.flipUp('#panel');
LazyMotion.zoomIn('#image', { scale: 0.9 });
LazyMotion.popIn('#badge');
LazyMotion.bounce('#btn');
LazyMotion.pulse('#dot', { repeat: 'infinite' });
LazyMotion.shake('#error-input');
LazyMotion.wiggle('#icon');
LazyMotion.float('#hero-art');

// Custom keyframes & custom preset registry
LazyMotion.play('#el', { opacity: [0, 1], rotate: [-6, 0] }, { duration: 0.45 });
LazyMotion.register('hero-drop', ({ distance = 24 } = {}) => ({
    keyframes: { opacity: [0, 1], y: [-distance, 0], scale: [0.94, 1] },
    options: { ...LazyMotion.SPRING.snappy },
}));
LazyMotion.preset('hero-drop', '#hero');
LazyMotion.presets(); // list all registered preset names

// Choreography: stagger, sequence, scroll reveal, scroll-linked, count-up
LazyMotion.stagger('.card', 'fade-up', { step: 0.06 });
await LazyMotion.sequence([
    ['#badge', 'pop'],
    ['#title', 'blur-in'],
    ['#total', 'count', { from: 0, to: '$94,200' }],
    ['#cta', 'bounce'],
]).finished;
LazyMotion.onReveal('#section', (el) => LazyMotion.fadeUp(el), { threshold: 0.2 });
LazyMotion.scroll('#progress-bar', { scaleX: [0, 1] }, { container: document.querySelector('.lazy-main') });
LazyMotion.countTo('#revenue', 48290, '$64,850', { duration: 0.85, bounce: true });
```

- Presets exported on `LazyMotion`: `EASE` (`outExpo`, `outQuart`) and `SPRING` (`snappy`, `popover`, `bouncy`, `soft`).
