---
title: Dialog
description: Centered modal dialog powered by native <dialog> with spring animations, optional header & footer, bare mode for advanced layouts, and automatic scrollable body.
category: Overlay
component: <x-lazy::dialog>
---

# Dialog

The **Dialog** component displays a modal in the center or top of the screen for action confirmations, compact forms, or fully custom layouts. Both header and footer are **optional** — when omitted, a close button floats neatly in the top-right corner, or you can use the `bare` prop for full control over the entire structure inside the modal.

## Installation

```bash
php artisan lazy:component dialog
```

Published files:
* `resources/views/lazy-components/dialog/index.blade.php`
* `resources/views/lazy-components/dialog/header.blade.php`
* `resources/views/lazy-components/dialog/body.blade.php`
* `resources/views/lazy-components/dialog/footer.blade.php`
* `resources/js/lazy/components/dialog.js`
* `resources/css/lazy/components/dialog.css`

---

## Basic Usage

```blade
<x-lazy::button data-lazy-dialog-open="confirm-archive">
    Archive Workspace
</x-lazy::button>

<x-lazy::dialog
    id="confirm-archive"
    title="Archive workspace?"
    description="Members will keep read-only access until you restore it."
>
    <p class="text-sm leading-relaxed text-secondary">
        Data proyek, riwayat deployment, dan variabel lingkungan tetap tersimpan aman dan bisa dipulihkan kapan saja.
    </p>

    <x-slot:footer>
        <div class="flex justify-end gap-2">
            <x-lazy::button variant="secondary" data-lazy-dialog-close>
                Cancel
            </x-lazy::button>
            <x-lazy::button data-lazy-dialog-close>
                Archive
            </x-lazy::button>
        </div>
    </x-slot:footer>
</x-lazy::dialog>
```

---

## Optional Header & Footer (Advanced Layout)

### Without Header & Footer (Floating Close)
When `title`, `description`, `header`, and `footer` are omitted, the dialog renders only the content and a floating close button in the top-right corner (which can be disabled with `:closeButton="false"`).

```blade
<x-lazy::dialog id="minimal-dialog" size="sm">
    <div class="text-center">
        <h3 class="text-base font-medium text-primary">Deployment succeeded</h3>
        <p class="mt-1.5 text-sm text-secondary">Build #482 is live on production.</p>
    </div>
</x-lazy::dialog>
```

### `bare` Mode + Subcomponents
Use the `bare` prop to remove the default padding wrapper so you can freely build split layouts, hero media, or combine it with `<x-lazy::dialog.header>`, `<x-lazy::dialog.body>`, and `<x-lazy::dialog.footer>`.

```blade
<x-lazy::dialog id="advanced-dialog" size="lg" bare>
    <div class="grid sm:grid-cols-5">
        <div class="bg-elevated/60 p-6 sm:col-span-2">
            {{-- Custom left panel --}}
        </div>
        <div class="flex flex-col sm:col-span-3">
            <x-lazy::dialog.header title="Invite member" description="Assign role for this workspace." />
            <x-lazy::dialog.body>
                {{-- Form content --}}
            </x-lazy::dialog.body>
            <x-lazy::dialog.footer>
                <x-lazy::button variant="secondary" data-lazy-dialog-close>Cancel</x-lazy::button>
                <x-lazy::button data-lazy-dialog-close>Send Invite</x-lazy::button>
            </x-lazy::dialog.footer>
        </div>
    </div>
</x-lazy::dialog>
```

---

## Variants

### Size (`size`) & Position (`position`)

Supports `xs`, `sm`, `md` *(default)*, `lg`, `xl`, and `full` sizes, as well as `center` *(default)* or `top` vertical positioning.

```blade
<x-lazy::dialog id="top-dialog" title="Quick Search" position="top" size="lg" backdrop="blur">
    ...
</x-lazy::dialog>
```

### Header with Icon

```blade
<x-lazy::dialog id="invite-dialog" title="Invite team member" description="Send an invitation link by email.">
    <x-slot:icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M19 8v6M22 11h-6" />
        </svg>
    </x-slot:icon>

    <p class="text-sm text-secondary">Form undangan anggota tim...</p>
</x-lazy::dialog>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | *(required)* | Unique ID targeted by `data-lazy-dialog-open` triggers. |
| `title` | `string\|null` | `null` | Dialog header title (optional). |
| `description` | `string\|null` | `null` | Short subtitle/description below the title (optional). |
| `size` | `string` | `'md'` | Maximum width of the dialog: `xs`, `sm`, `md`, `lg`, `xl`, `full`. |
| `position` | `string` | `'center'` | Vertical position of the modal: `center` or `top`. |
| `backdrop` | `string` | `'dim'` | Backdrop style: `dim`, `blur`, `none`. |
| `bare` | `bool` | `false` | Removes default header, footer, and padding wrapper for fully custom layouts. |
| `closeButton` | `bool` | `true` | Shows the close button (`×`) in the header or top-right corner. |
| `closeOutside` | `bool` | `true` | Closes the dialog when clicking outside the modal area. |
| `closeOnEscape` | `bool` | `true` | Closes the dialog when pressing the `Esc` key. |
| `lockScroll` | `bool` | `true` | Locks main page scrolling while the dialog is open. |

---

## Slots & Subcomponents

| Name | Description |
| :--- | :--- |
| `default` | Main content inside the dialog body (automatically scrollable with `data-lazy-scroll` unless `bare`). |
| `icon` | Icon to the left of the header title (automatically sized to `16×16px`). |
| `header` | Replaces the entire left header content with custom markup. |
| `footer` | Fixed action area at the bottom of the dialog with a subtle tonal background. |
| `<x-lazy::dialog.header>` | Header subcomponent for `bare` mode. |
| `<x-lazy::dialog.body>` | Scrollable body subcomponent (`data-lazy-scroll`) for `bare` mode. |
| `<x-lazy::dialog.footer>` | Footer subcomponent for `bare` mode. |

---

## Triggers & JavaScript Events

### HTML Triggers
* `data-lazy-dialog-open="dialog-id"` — Opens a dialog by its `id`.
* `data-lazy-dialog-close` — Closes the nearest dialog (or pass a `"dialog-id"` value to target a specific one).

### Dispatch from JavaScript / Livewire
```js
// Instance-first API (recommended)
const dialog = LazyDialog.get('confirm-archive');
if (dialog) {
    dialog.on('opened', ({ id }) => console.log('Opened:', id));
    dialog.on('closed', ({ id }) => console.log('Closed:', id));
    dialog.open();
}

// Stack-level helpers & shorthand static aliases
LazyDialog.close();                  // Close the topmost dialog in the stack
LazyDialog.closeAll();               // Close all open dialogs
LazyDialog.list();                   // List all registered dialogs with metadata
LazyDialog.active();                 // Stack of currently open dialog IDs
LazyDialog.isOpen('confirm-archive');
```

```php
// From a Livewire component
$this->dispatch('lazy-dialog-open', id: 'confirm-archive');
$this->dispatch('lazy-dialog-close', id: 'confirm-archive');
```

### Multi-Dialog Stack & `wire:navigate`
* Opening a second dialog on top of the first automatically stacks them (`data-level="1"`, `data-level="2"`, with `[data-stacked-behind]` on the underlying dialog and a lighter backdrop to prevent excessive darkening).
* Pressing `Esc` closes only the **topmost dialog** first.
* Dragging a text selection from inside the dialog onto the backdrop will not accidentally close the dialog.
* When navigating pages using `wire:navigate`, all open dialogs are automatically closed cleanly on the `livewire:navigating` hook.

### Lifecycle Events
* `lazy-dialog-opened` — Fired on the `<dialog>` element after the open animation completes.
* `lazy-dialog-closed` — Fired on the `<dialog>` element after the dialog finishes closing.
