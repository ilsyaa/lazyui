---
title: Sheet
description: Slide-over panel powered by native <dialog> with smooth spring animations, 4 edge directions, and full customization options.
category: Overlay
component: <x-lazy::sheet>
---

# Sheet

The **Sheet** component displays a side, top, or bottom panel over the main page without navigating away (ideal for detail forms, filters, settings, or action sheets).

## Installation

```bash
php artisan lazy:component sheet
```

Published files:
* `resources/views/lazy-components/sheet/index.blade.php`
* `resources/js/lazy/components/sheet.js`
* `resources/css/lazy/components/sheet.css`

---

## Basic Usage

```blade
<x-lazy::button data-lazy-sheet-open="demo-sheet">
    Open Sheet
</x-lazy::button>

<x-lazy::sheet id="demo-sheet" title="Edit Profile" description="Update your account information.">
    <p class="text-sm text-secondary">Form content or details here.</p>

    <x-slot:footer>
        <div class="flex justify-end gap-2">
            <x-lazy::button variant="secondary" data-lazy-sheet-close>
                Cancel
            </x-lazy::button>
            <x-lazy::button data-lazy-sheet-close>
                Save
            </x-lazy::button>
        </div>
    </x-slot:footer>
</x-lazy::sheet>
```

---

## Variants

### Position (`side`)

Supports 4 directions: `right` *(default)*, `left`, `top`, `bottom`.

```blade
<x-lazy::sheet id="sheet-left" title="Navigation" side="left" size="sm">
    ...
</x-lazy::sheet>

<x-lazy::sheet id="sheet-bottom" title="Actions" side="bottom" size="sm">
    ...
</x-lazy::sheet>
```

### Appearance (`variant`) & Backdrop (`backdrop`)

```blade
{{-- Flush against the screen edge with a blurred backdrop --}}
<x-lazy::sheet id="flush-sheet" title="Details" variant="flush" backdrop="blur" size="md">
    ...
</x-lazy::sheet>
```

### Header with Icon

```blade
<x-lazy::sheet id="icon-sheet" title="Notifications" description="Manage your alerts.">
    <x-slot:icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        </svg>
    </x-slot:icon>

    <p class="text-sm text-secondary">Isi notifikasi...</p>
</x-lazy::sheet>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | *(required)* | Unique ID targeted by `data-lazy-sheet-open` triggers. |
| `title` | `string\|null` | `null` | Sheet header title. |
| `description` | `string\|null` | `null` | Short subtitle/description below the title. |
| `side` | `string` | `'right'` | Edge from which the sheet slides in: `right`, `left`, `top`, `bottom`. |
| `size` | `string` | `'sm'` | Sheet size: `xs`, `sm`, `md`, `lg`, `xl`, `full`. |
| `variant` | `string` | `'floating'` | Placement style: `floating` or `flush` (attached to edge). |
| `backdrop` | `string` | `'dim'` | Backdrop style: `dim`, `blur`, `none`. |
| `closeButton` | `bool` | `true` | Shows the close button (`X`) in the top-right corner. |
| `closeOutside` | `bool` | `true` | Closes the sheet when clicking outside the sheet area. |
| `closeOnEscape` | `bool` | `true` | Closes the sheet when pressing the `Esc` key. |
| `lockScroll` | `bool` | `true` | Locks page scrolling behind the sheet while open (`false` to keep it scrollable). |

---

## Slots

| Slot | Description |
| :--- | :--- |
| `default` | Main content inside the sheet body (automatically scrollable). |
| `icon` | Icon to the left of the header title (automatically sized to `16×16px`). |
| `header` | Replaces the entire left header content with custom markup. |
| `footer` | Action area at the bottom of the sheet. |

---

## Triggers & JavaScript Events

### HTML Triggers
* `data-lazy-sheet-open="sheet-id"` — Opens a sheet by its `id`.
* `data-lazy-sheet-close` — Closes the nearest sheet (or pass a `"sheet-id"` value to target a specific one).

### Dispatch from JavaScript / Livewire
```js
// Instance-first API (recommended)
const sheet = LazySheet.get('demo-sheet');
if (sheet) {
    sheet.on('opened', ({ id }) => console.log('Opened:', id));
    sheet.on('closed', ({ id }) => console.log('Closed:', id));
    sheet.open();
}

// Stack-level helpers & shorthand static aliases
LazySheet.close();              // Close the topmost sheet in the stack
LazySheet.closeAll();           // Close all open sheets
LazySheet.list();               // List all registered sheets with metadata
LazySheet.active();             // Stack of currently open sheet IDs
LazySheet.isOpen('demo-sheet');
```

```php
// From a Livewire component
$this->dispatch('lazy-sheet-open', id: 'demo-sheet');
$this->dispatch('lazy-sheet-close', id: 'demo-sheet');
```

### Multi-Sheet Stack & `wire:navigate`
* Opening a second sheet on top of the first automatically stacks them (`data-level="1"`, `data-level="2"`, with `[data-stacked-behind]` on the underlying sheet and a lighter backdrop to prevent excessive darkening).
* Pressing `Esc` closes only the **topmost sheet** first.
* When navigating pages using `wire:navigate`, all open sheets are automatically closed cleanly on the `livewire:navigating` hook.

### Lifecycle Events
* `lazy-sheet-opened` — Fired on the `<dialog>` element after the open animation completes.
* `lazy-sheet-closed` — Fired on the `<dialog>` element after the sheet finishes closing.
