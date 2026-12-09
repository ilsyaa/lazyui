---
title: Switch
description: Accessible zero-JS toggle switch component (role="switch") with label, description, left/right alignment, and card variant support.
category: Input
component: <x-lazy::switch>
---

# Switch

The **Switch** component (`<x-lazy::switch>`) is used to toggle binary settings on or off immediately. Built on `<input type="checkbox" role="switch">` with pure CSS animations, it supports `old()`, `$errors`, `wire:model`, left/right alignment, and `variant="card"`.

## Installation

```bash
php artisan lazy:component switch
```

Published files:
* `resources/views/lazy-components/switch/index.blade.php`
* `resources/css/lazy/components/switch.css`

---

## Basic Usage

```blade
<x-lazy::switch
    name="auto_deploy"
    label="Automatic deployments"
    description="Deploy automatically whenever changes are pushed to main."
    checked
/>
```

---

## Variations

### Alignment (`left` vs `right`)

Use `align="right"` to place the label on the left and the switch on the right (ideal for settings lists):

```blade
<div class="space-y-4">
    <x-lazy::switch
        align="right"
        label="Two-factor authentication"
        description="Require an authenticator code on sign in."
        checked
    />

    <x-lazy::switch
        align="right"
        label="Maintenance mode"
        description="Temporarily disable public access while migrating."
    />
</div>
```

### Card Variant (`variant="card"`)

```blade
<x-lazy::switch
    variant="card"
    label="Public preview URLs"
    description="Generate shareable preview links for every pull request."
    checked
>
    <x-slot:icon>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10" />
            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
        </svg>
    </x-slot:icon>
</x-lazy::switch>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Field name (`old()` & `$errors` handled automatically). |
| `id` | `string\|null` | `auto` | Unique switch ID. |
| `value` | `string` | `'1'` | Value submitted when active. |
| `checked` | `bool` | `false` | Initial active state. |
| `label` | `string\|null` | `null` | Label text (can also be passed via the default `$slot`). |
| `description` | `string\|null` | `null` | Short description below the label. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `size` | `string` | `'md'` | `sm`, `md`, `lg`. |
| `align` | `string` | `'left'` | Switch position: `left` (switch on the left) or `right` (switch on the right). |
| `variant` | `string` | `'default'` | `default` or `card` (supports `<x-slot:icon>`). |
| `invalid` | `bool` | `false` | Force error state. |
| `disabled` | `bool` | `false` | Disable the switch. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |
