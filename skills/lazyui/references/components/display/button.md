---
title: Button
description: Versatile interactive button supporting semantic variants, sizes, pill shapes, icons, loading states, links, and button groups.
category: Display
component: <x-lazy::button>
---

# Button

The **Button** component (`<x-lazy::button>`) provides a consistent button that automatically adapts to light/dark themes and surface styles (`shadow`, `border`, `flat`).

## Installation

```bash
php artisan lazy:component button
```

Published files:
* `resources/views/lazy-components/button/index.blade.php`
* `resources/views/lazy-components/button/group.blade.php`

---

## Basic Usage

```blade
<x-lazy::button>Save Changes</x-lazy::button>
<x-lazy::button variant="secondary">Cancel</x-lazy::button>
<x-lazy::button variant="outline">Export</x-lazy::button>
<x-lazy::button variant="ghost">Learn more</x-lazy::button>
<x-lazy::button variant="danger">Delete</x-lazy::button>
```

---

## Sizes & Shapes

Use the `size` (`xs`, `sm`, `md`, `lg`) and `shape` (`default`, `pill`) props:

```blade
<x-lazy::button size="xs">Extra Small</x-lazy::button>
<x-lazy::button size="sm">Small</x-lazy::button>
<x-lazy::button size="md">Medium</x-lazy::button>
<x-lazy::button size="lg">Large</x-lazy::button>
<x-lazy::button shape="pill">Rounded Pill</x-lazy::button>
```

---

## Icons & Icon-Only (`square`)

```blade
<x-lazy::button>
    <x-slot:icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <path d="M12 5v14M5 12h14" />
        </svg>
    </x-slot:icon>
    New Item
</x-lazy::button>

<x-lazy::button variant="secondary" square aria-label="Settings">
    <x-slot:icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M2 12h3M19 12h3" />
        </svg>
    </x-slot:icon>
</x-lazy::button>
```

---

## Loading, Disabled & Link (`href`)

```blade
<x-lazy::button :loading="true">Saving...</x-lazy::button>
<x-lazy::button :disabled="true">Disabled</x-lazy::button>
<x-lazy::button href="/docs" variant="outline">Open Docs</x-lazy::button>
```

---

## Button Group

Use `<x-lazy::button.group>` to group multiple buttons horizontally:

```blade
<x-lazy::button.group>
    <x-lazy::button variant="secondary" size="sm">Day</x-lazy::button>
    <x-lazy::button variant="secondary" size="sm">Week</x-lazy::button>
    <x-lazy::button variant="secondary" size="sm">Month</x-lazy::button>
</x-lazy::button.group>
```

---

## Props `<x-lazy::button>`

| Prop | Default | Options | Description |
| :--- | :--- | :--- | :--- |
| `variant` | `'primary'` | `'primary'`, `'secondary'`, `'outline'`, `'ghost'`, `'danger'`, `'success'`, `'warning'` | Visual style of the button |
| `size` | `'md'` | `'xs'`, `'sm'`, `'md'`, `'lg'` | Height, padding, and font size |
| `shape` | `'default'` | `'default'`, `'pill'` | Corner roundness |
| `type` | `'button'` | `'button'`, `'submit'`, `'reset'` | `type` attribute on `<button>` |
| `href` | `null` | `string \| null` | Render as `<a>` when provided |
| `square` | `false` | `bool` | 1:1 aspect ratio icon button |
| `loading` | `false` | `bool` | Display a spinner and disable clicks |
| `disabled` | `false` | `bool` | Disabled state |
