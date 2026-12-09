---
title: Popover
description: Floating panel for interactive content (filters, mini forms, profile cards) with click/hover triggers, 8 positioning directions, and an optional arrow.
category: Overlay
component: <x-lazy::popover>
---

# Popover

The **Popover** component (`<x-lazy::popover>`) displays a floating panel anchored to a trigger element for interactive content such as table filters, compact forms, quick confirmations, or user profile cards.

## Installation

```bash
php artisan lazy:component popover
```

Published files:
* `resources/views/lazy-components/popover/index.blade.php`
* `resources/js/lazy/components/popover.js`
* `resources/css/lazy/components/popover.css`

---

## Basic Usage

```blade
<x-lazy::popover title="Filter deployments" description="Narrow down results by status." width="w-80">
    <x-slot:trigger>
        <x-lazy::button variant="secondary">Filters</x-lazy::button>
    </x-slot:trigger>

    <div class="space-y-3">
        <x-lazy::select label="Environment" :options="['production' => 'Production', 'staging' => 'Staging']" value="production" />
        <x-lazy::switch label="Only failed builds" />
    </div>

    <x-slot:footer>
        <div class="flex justify-end gap-2">
            <x-lazy::button variant="secondary" size="sm" data-lazy-popover-close>Reset</x-lazy::button>
            <x-lazy::button size="sm" data-lazy-popover-close>Apply</x-lazy::button>
        </div>
    </x-slot:footer>
</x-lazy::popover>
```

---

## Variants

### Position (`position`) & Arrow (`arrow`)

Supports 8 directions: `bottom` *(default)*, `bottom-start`, `bottom-end`, `top`, `top-start`, `top-end`, `left`, and `right`, with automatic flipping when near the viewport edge.

```blade
<x-lazy::popover position="top" arrow title="Storage quota" close-button>
    <x-slot:trigger>
        <x-lazy::button variant="secondary" size="sm">Top + Arrow</x-lazy::button>
    </x-slot:trigger>

    <p class="text-xs leading-relaxed text-secondary">
        You have used 4.2 GB of your 10 GB workspace storage allowance.
    </p>
</x-lazy::popover>
```

### Hover Trigger & `bare` Mode (Profile Card)

```blade
<x-lazy::popover hover position="bottom-start" width="w-72" bare>
    <x-slot:trigger>
        <x-lazy::button variant="ghost" size="sm">@nadia</x-lazy::button>
    </x-slot:trigger>

    <div class="p-4">
        <p class="text-sm font-medium text-primary">Nadia Putri</p>
        <p class="text-xs text-muted">Staff Infrastructure Engineer</p>
        <p class="mt-2 text-xs leading-relaxed text-secondary">
            Maintaining edge deployments and runtime observability.
        </p>
    </div>
</x-lazy::popover>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string\|null` | `auto` | Unique popover ID for the `LazyPopover` JS API. |
| `title` | `string\|null` | `null` | Popover header title (optional). |
| `description` | `string\|null` | `null` | Short description below the title (optional). |
| `position` | `string` | `'bottom'` | `bottom`, `bottom-start`, `bottom-end`, `top`, `top-start`, `top-end`, `left`, `right`. |
| `width` | `string` | `'w-72'` | Tailwind width class (`w-64`, `w-72`, `w-80`, `w-96`). |
| `on` | `string` | `'click'` | Open trigger mode: `'click'` or `'hover'`. |
| `hover` | `bool` | `false` | Shorthand for `on="hover"`. |
| `offset` | `int` | `8` | Distance between the panel and trigger in pixels. |
| `arrow` | `bool` | `false` | Displays a pointer arrow toward the trigger. |
| `closeButton` | `bool` | `false` | Displays a close button (`×`) in the header. |
| `closeOutside` | `bool` | `true` | Closes when clicking outside the panel and trigger. |
| `closeOnEscape` | `bool` | `true` | Closes when pressing the `Esc` key. |
| `bare` | `bool` | `false` | Removes default header/body/footer wrappers for a fully custom layout. |

---

## JavaScript API & Events

```js
const popover = LazyPopover.get('my-popover');

if (popover) {
    popover.on('opened', ({ id }) => console.log('Opened:', id));
    popover.on('closed', ({ id }) => console.log('Closed:', id));
    popover.open();
}

LazyPopover.closeAll();
```

* `data-lazy-popover-close` — Button attribute inside a popover to close the nearest popover (or pass `"popover-id"`).
* `lazy-popover-opened` (`popover.on('opened', fn)`) — Fired when the popover opens.
* `lazy-popover-closed` (`popover.on('closed', fn)`) — Fired when the popover closes.
