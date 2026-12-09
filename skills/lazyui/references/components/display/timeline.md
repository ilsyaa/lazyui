# Timeline (`<x-lazy::timeline>`)

Publish with:
```bash
php artisan lazy:component timeline
```

Vertical activity log and audit feed with semantic status markers, optional icon/meta/body slots, solid/dashed connector lines, and viewport-aware staggered draw-down animation (`LazyTimeline.get(id)?.animate()`).

## Usage

```blade
<x-lazy::timeline id="deploy-log" line="solid">
    <x-lazy::timeline.item title="Release v2.4.0 deployed" description="Zero-downtime rollout complete." time="2 mins ago" variant="success">
        <x-slot:meta><x-lazy::badge size="xs" variant="success">v2.4.0</x-lazy::badge></x-slot:meta>
    </x-lazy::timeline.item>
    <x-lazy::timeline.item title="Backup verified" time="18 mins ago" variant="info" />
</x-lazy::timeline>
```

## Props

- `<x-lazy::timeline>`: `id`, `compact` (`bool`, default `false`), `line` (`solid|dashed`, default `'solid'`), `animate` (`bool`, default `true`)
- `<x-lazy::timeline.item>`: `title`, `description`, `time`, `variant` (`default|info|success|warning|danger`), `active` (`bool`)
- Slots on item: `icon` (replaces status dot), `meta` (inline badge beside title), default slot (rich body below description)

## JS API (`window.LazyTimeline`)

```js
// Resolve the instance and replay the staggered draw-down animation
const timeline = LazyTimeline.get('deploy-log');
timeline?.animate();
```
