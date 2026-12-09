---
title: Dropdown
description: Floating action menu with viewport-aware positioning, keyboard navigation, shortcut keycaps, checkbox items, and nested submenus.
category: Overlay
component: <x-lazy::dropdown>
---

# Dropdown

The **Dropdown** component (`<x-lazy::dropdown>`) displays an action menu, profile menu, or context menu anchored around a trigger element with smooth animations and full keyboard navigation.

## Installation

```bash
php artisan lazy:component dropdown
```

Published files:
* `resources/views/lazy-components/dropdown/index.blade.php`
* `resources/views/lazy-components/dropdown/item.blade.php`
* `resources/views/lazy-components/dropdown/label.blade.php`
* `resources/views/lazy-components/dropdown/separator.blade.php`
* `resources/views/lazy-components/dropdown/submenu.blade.php`
* `resources/js/lazy/components/dropdown.js`
* `resources/css/lazy/components/dropdown.css`

---

## Basic Usage

`<x-slot:trigger>` is optional — when omitted, `<x-lazy::dropdown>` renders a `•••` icon button automatically:

```blade
<x-lazy::dropdown>
    <x-slot:trigger>
        <x-lazy::button variant="secondary">Actions</x-lazy::button>
    </x-slot:trigger>

    <x-lazy::dropdown.label>Project</x-lazy::dropdown.label>
    <x-lazy::dropdown.item kbd="⌘E">Edit settings</x-lazy::dropdown.item>
    <x-lazy::dropdown.item kbd="⌘D">Duplicate</x-lazy::dropdown.item>
    <x-lazy::dropdown.separator />
    <x-lazy::dropdown.item variant="danger" kbd="⌫">Delete</x-lazy::dropdown.item>
</x-lazy::dropdown>
```

---

## Variants

### Position (`position`) & Width (`width`)

Supports `bottom-start` *(default)*, `bottom-end`, `top-start`, `top-end`, `left`, and `right` with auto-flip when near the viewport edge.

```blade
<x-lazy::dropdown position="bottom-end" width="w-64">
    ...
</x-lazy::dropdown>
```

### Nested Submenu & Checkbox Items

```blade
<x-lazy::dropdown>
    <x-slot:trigger>
        <x-lazy::button variant="secondary">View</x-lazy::button>
    </x-slot:trigger>

    <x-lazy::dropdown.item :checked="true" keep-open>Show status bar</x-lazy::dropdown.item>
    <x-lazy::dropdown.item :checked="false" keep-open>Show line numbers</x-lazy::dropdown.item>
    <x-lazy::dropdown.separator />
    <x-lazy::dropdown.submenu label="Export as">
        <x-lazy::dropdown.item>CSV (.csv)</x-lazy::dropdown.item>
        <x-lazy::dropdown.item>JSON (.json)</x-lazy::dropdown.item>
        <x-lazy::dropdown.item>PDF (.pdf)</x-lazy::dropdown.item>
    </x-lazy::dropdown.submenu>
</x-lazy::dropdown>
```

### Data-Driven Items (`:items` / JSON)

Pass a PHP array or JSON string via `items`. Supports `label`, `heading`, `separator` (`'---'`), `href`, `kbd`, `description`, `checked`, `variant` (`danger`), `disabled`, `icon`, `attributes`, and nested `children` submenus.

```blade
<x-lazy::dropdown
    :items="[
        ['heading' => 'Project'],
        ['label' => 'Edit', 'kbd' => '⌘E'],
        ['label' => 'Export', 'children' => [
            ['label' => 'CSV (.csv)'],
            ['label' => 'JSON (.json)'],
        ]],
        '---',
        ['label' => 'Delete', 'variant' => 'danger', 'kbd' => '⌫'],
    ]"
>
    <x-slot:trigger>
        <x-lazy::button variant="secondary">Actions</x-lazy::button>
    </x-slot:trigger>
</x-lazy::dropdown>
```

---

## Props `<x-lazy::dropdown>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string\|null` | `auto` | Unique dropdown ID for the `LazyDropdown` JS API. |
| `position` | `string` | `'bottom-start'` | `bottom-start`, `bottom-end`, `top-start`, `top-end`, `left`, `right`. |
| `width` | `string` | `'w-48'` | Tailwind width class (`w-44`, `w-48`, `w-56`) or `'trigger'`. |
| `offset` | `int` | `6` | Distance between the panel and trigger in pixels. |
| `items` | `array\|string` | `[]` | Array or JSON string of menu items (`label`, `heading`, `separator`/`'---'`, `href`, `kbd`, `description`, `checked`, `variant`, `disabled`, `icon`, `attributes`, `children`). |

## Props `<x-lazy::dropdown.item>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `href` | `string\|null` | `null` | Renders as an `<a>` tag when provided. |
| `navigate` | `bool` | `false` | Adds `wire:navigate` to the link. |
| `variant` | `string` | `'default'` | `default` or `danger`. |
| `description` | `string\|null` | `null` | Short description below the label. |
| `kbd` | `string\|null` | `null` | Shortcut keycap on the right side. |
| `checked` | `bool\|null` | `null` | Displays a check indicator (`true`/`false`). |
| `keepOpen` | `bool` | `false` | Keeps the menu open when the item is clicked. |
| `disabled` | `bool` | `false` | Disables the item. |

---

## JavaScript API & Events

```js
const dropdown = LazyDropdown.get('my-dropdown');

if (dropdown) {
    dropdown.on('opened', ({ id }) => console.log('Opened:', id));
    dropdown.on('closed', ({ id }) => console.log('Closed:', id));
    dropdown.toggle();
}

LazyDropdown.closeAll();
```

* `lazy-dropdown-opened` (`dropdown.on('opened', fn)`) — Fired when the menu opens.
* `lazy-dropdown-closed` (`dropdown.on('closed', fn)`) — Fired when the menu closes.
