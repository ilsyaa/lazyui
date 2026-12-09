---
title: Layout Navigation
description: Vertical sidebar navigation component with group labels, badges, automatic icon sizing, and JavaScript-free collapsible submenus.
category: Layout
component: <x-lazy::layout.nav>
---

# Layout Navigation

The **Layout Navigation** component provides a consistent sidebar menu structure, supporting labeled groups, badges, uniformly sized icon slots, and collapsible submenus (including nested ones) powered by native `<details>`.

## Installation

```bash
php artisan lazy:component layout
```

Files published to `resources/views/lazy-components/layout/nav/`:
* `index.blade.php` (`<x-lazy::layout.nav>`)
* `group.blade.php` (`<x-lazy::layout.nav.group>`)
* `item.blade.php` (`<x-lazy::layout.nav.item>`)

---

## Basic Usage

```blade
<x-lazy::layout.nav>
    <x-lazy::layout.nav.group label="Main">
        <x-lazy::layout.nav.item href="/admin" :active="request()->is('admin')">
            <x-slot:icon>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                    <path d="M12 15L12 18" />
                </svg>
            </x-slot:icon>
            Home
        </x-lazy::layout.nav.item>

        <x-lazy::layout.nav.item href="/admin/orders" badge="12">
            Orders
        </x-lazy::layout.nav.item>
    </x-lazy::layout.nav.group>
</x-lazy::layout.nav>
```

---

## Collapsible & Nested Submenus

Add the `collapsible` attribute to `<x-lazy::layout.nav.group>` to create a toggleable group, and `open` to have it expanded by default.

```blade
<x-lazy::layout.nav.group label="Channels">
    <x-lazy::layout.nav.group label="Sales channels" collapsible open>
        <x-lazy::layout.nav.item href="#">Online store</x-lazy::layout.nav.item>
        <x-lazy::layout.nav.item href="#">Point of sale</x-lazy::layout.nav.item>

        {{-- Nested Collapsible --}}
        <x-lazy::layout.nav.group label="Marketplaces" collapsible>
            <x-lazy::layout.nav.item href="#">Shopee</x-lazy::layout.nav.item>
            <x-lazy::layout.nav.item href="#">Tokopedia</x-lazy::layout.nav.item>
        </x-lazy::layout.nav.group>
    </x-lazy::layout.nav.group>
</x-lazy::layout.nav.group>
```

> Add `name="accordion-group"` to multiple `<x-lazy::layout.nav.group collapsible>` elements if you want only one group open at a time (exclusive accordion).

---

## Props

### `<x-lazy::layout.nav>`
| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label` | `string` | `'Navigation'` | Value of `aria-label` for `<nav>` accessibility. |

### `<x-lazy::layout.nav.group>`
| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `label` | `string\|null` | `null` | Menu group heading or collapse toggle label. |
| `collapsible` | `bool` | `false` | Turns the group into a `<details>`-based dropdown/collapsible menu. |
| `open` | `bool` | `false` | Expands the group by default (only applies when `collapsible="true"`). |
| `name` | `string\|null` | `null` | Group name for an exclusive accordion (only one open at a time). |

### `<x-lazy::layout.nav.item>`
| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `href` | `string` | `'#'` | Destination URL for the link. |
| `active` | `bool` | `false` | Marks the item as the active page (`aria-current="page"`). |
| `badge` | `string\|int\|null` | `null` | Small numeric/text badge on the right side of the item. |

---

## Slots

* **`icon`** (on collapsible `nav.group` & `nav.item`): Automatic `16×16px` icon wrapper (`size-4 [&>svg]:size-full`), ensuring any `<svg>` passed in is uniformly sized without manual size classes.
