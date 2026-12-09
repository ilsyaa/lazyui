---
title: Input
description: Versatile input component with label support, automatic validation, prefix/suffix, input groups, and built-in interactive controls.
category: Input
component: <x-lazy::input>
---

# Input

The **Input** component is designed to stay consistent with `<x-lazy::button>` (exact same height and border radius at every size) and supports various Laravel form scenarios, Livewire `wire:model`, and built-in interactive controls without external dependencies.

## Installation

```bash
php artisan lazy:component input
```

Published files:
* `resources/views/lazy-components/input/index.blade.php`
* `resources/views/lazy-components/input/group.blade.php`
* `resources/views/lazy-components/input/addon.blade.php`
* `resources/js/lazy/components/input.js`
* `resources/css/lazy/components/input.css`

---

## Basic Usage

```blade
<x-lazy::input
    name="email"
    type="email"
    label="Email address"
    label-trailing="Required"
    placeholder="nadia@company.com"
    hint="We will only use this for workspace notifications."
    required
/>
```

---

## Variations

### Variant (`outline` & `filled`)

```blade
<x-lazy::input variant="outline" placeholder="Outline input..." />
<x-lazy::input variant="filled" placeholder="Filled input..." />
```

### Sizes (`size`)

Sizes `xs` (`h-7`), `sm` (`h-8`), `md` *(default, `h-9`)*, and `lg` (`h-10`) align precisely with `<x-lazy::button>`.

```blade
<div class="flex items-center gap-2">
    <x-lazy::input size="sm" placeholder="Small input" />
    <x-lazy::button size="sm">Save</x-lazy::button>
</div>
```

### Prefix, Suffix, Icon & Keycap

```blade
<x-lazy::input prefix="https://" suffix=".lazyui.dev" placeholder="my-app" />

<x-lazy::input type="search" kbd="⌘K" placeholder="Search documentation...">
    <x-slot:icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
        </svg>
    </x-slot:icon>
</x-lazy::input>
```

### Interactive Controls (`revealable`, `clearable`, `copyable`)

```blade
<x-lazy::input type="password" label="Password" revealable placeholder="Enter password" />
<x-lazy::input type="search" label="Filter" clearable value="Laravel 13" />
<x-lazy::input label="API Token" copyable readonly value="lzy_live_98a7f6c5d4" />
```

### Input Group (`<x-lazy::input.group>`)

```blade
<x-lazy::input.group>
    <x-lazy::input.addon>https://</x-lazy::input.addon>
    <x-lazy::input placeholder="workspace-slug" />
    <x-lazy::button>Claim</x-lazy::button>
</x-lazy::input.group>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `type` | `string` | `'text'` | All HTML input types (`text`, `email`, `password`, `number`, `search`, `date`, `file`, etc.). |
| `name` | `string\|null` | `null` | Field name; automatically checks `$errors->first($name)` if `error` is not manually provided. |
| `id` | `string\|null` | `auto` | Input ID (automatically generated if `label` is set). |
| `label` | `string\|null` | `null` | Optional label above the input. |
| `labelTrailing` | `string\|null` | `null` | Text/slot on the right side of the label row. |
| `hint` | `string\|null` | `null` | Helper text below the input. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `size` | `string` | `'md'` | `xs`, `sm`, `md`, `lg`. |
| `variant` | `string` | `'outline'` | `outline` or `filled`. |
| `prefix` | `string\|null` | `null` | Prefix text/slot inside the input. |
| `suffix` | `string\|null` | `null` | Suffix text/slot inside the input. |
| `kbd` | `string\|null` | `null` | Keycap shortcut on the right side of the input. |
| `clearable` | `bool` | `false` | Show the clear button (`×`) when populated (automatically dispatches `input` & `change` events). |
| `revealable` | `bool` | `false` | Show the password toggle button (for `type="password"`). |
| `copyable` | `bool` | `false` | Show the copy-to-clipboard button. |
| `loading` | `bool` | `false` | Show a loading spinner on the right side. |
| `invalid` | `bool` | `false` | Force the error state appearance. |
| `disabled` | `bool` | `false` | Disable the input. |
| `readonly` | `bool` | `false` | Read-only mode. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

---

## Slots & Subcomponents

| Name | Description |
| :--- | :--- |
| `icon` | Leading icon on the left side of the input (`16×16px`). |
| `iconTrailing` | Trailing icon on the right side of the input. |
| `prefix` / `suffix` | Custom prefix/suffix content inside the input. |
| `labelTrailing` | Content on the right side of the label (e.g., `Forgot password?` link). |
| `<x-lazy::input.group>` | Combines inputs, addons, and buttons into a single unified border frame. |
| `<x-lazy::input.addon>` | Static text/icon block inside `<x-lazy::input.group>`. |
