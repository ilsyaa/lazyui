---
title: Checkbox
description: Adaptive checkbox component with support for descriptions, indeterminate state, card variant, and checkbox groups.
category: Input
component: <x-lazy::checkbox>
---

# Checkbox

The **Checkbox** component (`<x-lazy::checkbox>` and `<x-lazy::checkbox.group>`) supports basic states, `indeterminate`, `description`, `variant="card"`, auto-checked state from Laravel's `old()`, and automatic **Select All** synchronization.

## Installation

```bash
php artisan lazy:component checkbox
```

Published files:
* `resources/views/lazy-components/checkbox/index.blade.php`
* `resources/views/lazy-components/checkbox/group.blade.php`
* `resources/js/lazy/components/checkbox.js`
* `resources/css/lazy/components/checkbox.css`

---

## Basic Usage

```blade
<x-lazy::checkbox
    name="terms"
    label="Accept terms and privacy policy"
    description="You agree to our service terms and data processing agreement."
    checked
/>
```

---

## Variations

### Checkbox Group (`vertical`, `horizontal`, `grid`)

```blade
<x-lazy::checkbox.group
    name="notifications"
    label="Email notifications"
    hint="You can change these preferences anytime."
>
    <x-lazy::checkbox name="notifications[]" value="deploys" label="Deployment status" checked />
    <x-lazy::checkbox name="notifications[]" value="security" label="Security alerts" checked />
    <x-lazy::checkbox name="notifications[]" value="billing" label="Weekly billing digest" />
</x-lazy::checkbox.group>
```

### Card Variant (`variant="card"`)

```blade
<x-lazy::checkbox.group label="Workspace add-ons" orientation="grid">
    <x-lazy::checkbox
        variant="card"
        name="addons[]"
        value="backups"
        label="Automated backups"
        description="Daily encrypted snapshots retained for 30 days."
        checked
    >
        <x-slot:icon>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
        </x-slot:icon>
    </x-lazy::checkbox>
</x-lazy::checkbox.group>
```

### Indeterminate & Select All

Add `data-lazy-checkbox-all=".child-perm"` to the parent checkbox to automatically synchronize checked and indeterminate states:

```blade
<x-lazy::checkbox label="Select all permissions" data-lazy-checkbox-all=".perm-item" />
<div class="ml-6 mt-2 space-y-2">
    <x-lazy::checkbox class="perm-item" label="Read deployments" checked />
    <x-lazy::checkbox class="perm-item" label="Trigger rollback" />
</div>
```

---

## Props `<x-lazy::checkbox>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Field name (automatically handles `old()` & `$errors`, including `name[]` arrays). |
| `id` | `string\|null` | `auto` | Unique checkbox ID. |
| `value` | `string` | `'1'` | Value submitted when checked. |
| `checked` | `bool` | `false` | Initial checked state. |
| `indeterminate` | `bool` | `false` | Partial (indeterminate) dash state. |
| `label` | `string\|null` | `null` | Label text (can also be passed via the default `$slot`). |
| `description` | `string\|null` | `null` | Short description below the label. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `size` | `string` | `'md'` | `sm`, `md`, `lg`. |
| `variant` | `string` | `'default'` | `default` or `card` (supports `<x-slot:icon>`). |
| `invalid` | `bool` | `false` | Force the error state. |
| `disabled` | `bool` | `false` | Disable the checkbox. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

## Props `<x-lazy::checkbox.group>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Group name used to read `$errors->first($name)`. |
| `label` | `string\|null` | `null` | Group `<legend>` title. |
| `labelTrailing` | `string\|null` | `null` | Right-aligned text/slot on the group title row. |
| `hint` | `string\|null` | `null` | Helper text below the group. |
| `error` | `string\|null` | `null` | Group error message. |
| `orientation` | `string` | `'vertical'` | `vertical`, `horizontal`, or `grid`. |
| `required` | `bool` | `false` | Mark the group as required (`*`). |
