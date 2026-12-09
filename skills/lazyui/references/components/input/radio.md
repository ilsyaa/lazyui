---
title: Radio
description: Adaptive radio button and radio group component with description support, card variant, @aware prop inheritance, and zero-JS native behavior.
category: Input
component: <x-lazy::radio>
---

# Radio

The **Radio** component (`<x-lazy::radio>` and `<x-lazy::radio.group>`) runs purely with HTML + CSS without any additional JS dependencies. It uses `@aware` so the `name`, `size`, `variant`, and `disabled` props on `<x-lazy::radio.group>` are automatically inherited by all options inside it.

## Installation

```bash
php artisan lazy:component radio
```

Published files:
* `resources/views/lazy-components/radio/index.blade.php`
* `resources/views/lazy-components/radio/group.blade.php`
* `resources/css/lazy/components/radio.css`

---

## Basic Usage

```blade
<x-lazy::radio.group
    name="visibility"
    label="Repository visibility"
    hint="You can change visibility later in repository settings."
>
    <x-lazy::radio
        value="public"
        label="Public"
        description="Anyone on the internet can see this repository."
        checked
    />
    <x-lazy::radio
        value="private"
        label="Private"
        description="Only invited workspace members can access."
    />
</x-lazy::radio.group>
```

---

## Variations

### Card Variant (`variant="card"`)

Set `variant="card"` on `<x-lazy::radio.group>` (or per item). Supports `<x-slot:icon>` and `<x-slot:trailing>`:

```blade
<x-lazy::radio.group name="plan" label="Select a plan" variant="card" orientation="grid">
    <x-lazy::radio
        value="starter"
        label="Starter"
        description="Up to 3 team members and 10 deployments/day."
        checked
    >
        <x-slot:trailing>$0/mo</x-slot:trailing>
    </x-lazy::radio>

    <x-lazy::radio
        value="pro"
        label="Pro"
        description="Unlimited members, previews, and custom domains."
    >
        <x-slot:trailing>$20/mo</x-slot:trailing>
    </x-lazy::radio>
</x-lazy::radio.group>
```

### Segmented Variant (`variant="segmented"`)

Use `variant="segmented"` on `<x-lazy::radio.group>` to create a compact segmented selection control based on native radio inputs:

```blade
<x-lazy::radio.group name="interval" label="Billing interval" variant="segmented">
    <x-lazy::radio value="monthly" label="Monthly" checked />
    <x-lazy::radio value="quarterly" label="Quarterly" />
    <x-lazy::radio value="yearly" label="Yearly" />
</x-lazy::radio.group>
```

### Horizontal Group, Sizes & States

```blade
<x-lazy::radio.group name="region" label="Billing cycle" orientation="horizontal">
    <x-lazy::radio value="monthly" label="Monthly" checked />
    <x-lazy::radio value="yearly" label="Yearly (Save 20%)" />
</x-lazy::radio.group>
```

---

## Props `<x-lazy::radio>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `@aware` | Radio group name (automatically inherited from `<x-lazy::radio.group>` + `old()`). |
| `id` | `string\|null` | `auto` | Unique radio ID. |
| `value` | `string` | `''` | Option value when selected. |
| `checked` | `bool` | `false` | Initial selected state. |
| `label` | `string\|null` | `null` | Label text (can also be passed via the default `$slot`). |
| `description` | `string\|null` | `null` | Short description below the label. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `size` | `string` | `'md'` | `sm`, `md`, `lg` (inherited from the group if omitted). |
| `variant` | `string` | `'default'` | `default`, `card`, or `segmented` (`<x-slot:icon>` / `<x-slot:trailing>`). |
| `invalid` | `bool` | `false` | Force error state. |
| `disabled` | `bool` | `false` | Disable the option. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

## Props `<x-lazy::radio.group>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Shared field name for all nested `<x-lazy::radio>` components. |
| `label` | `string\|null` | `null` | Group `<legend>` title. |
| `labelTrailing` | `string\|null` | `null` | Trailing text/slot on the right side of the group title row. |
| `hint` | `string\|null` | `null` | Helper text below the group. |
| `error` | `string\|null` | `null` | Group error message. |
| `orientation` | `string` | `'vertical'` | `vertical`, `horizontal`, or `grid`. |
| `size` | `string` | `'md'` | Default size for all radios inside the group. |
| `variant` | `string` | `'default'` | Default variant for all radios inside the group (`default` / `card`). |
| `disabled` | `bool` | `false` | Disable the entire group. |
| `required` | `bool` | `false` | Mark the group as required (`*`). |
