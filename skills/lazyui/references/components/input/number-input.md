---
title: Number Input
description: Numeric stepper input with split/stacked/none controls, hold-to-repeat, floating-point safe precision, min/max clamping, prefix/suffix, and LazyNumberInput.get(id).
category: Input
component: <x-lazy::number-input>
---

# Number Input (`<x-lazy::number-input>`)

```bash
php artisan lazy:component number-input
```

## Basic Usage

```blade
<x-lazy::number-input
    name="seats"
    label="Team seats"
    :value="5"
    :min="1"
    :max="50"
/>

<x-lazy::number-input
    name="price"
    label="Unit price"
    :value="19.99"
    :step="0.25"
    :precision="2"
    prefix="$"
    controls="stacked"
/>
```

## Props

- `name`, `id`, `label`, `labelTrailing`, `hint`, `error`, `value`, `placeholder`
- `min` (`int|float|null`), `max` (`int|float|null`), `step` (`1`), `precision` (`int|null`, auto-inferred from `step`)
- `controls` (`'split'|'stacked'|'none'`, default `'split'`)
- `prefix`, `suffix`, `size` (`xs|sm|md|lg`), `variant` (`outline|filled`)
- `clampOnBlur` (`bool`, default `true`), `allowEmpty` (`bool`, default `true`), `wheel` (`bool`, default `false`)
- `invalid`, `disabled`, `readonly`, `required`

## JavaScript API & Events (`window.LazyNumberInput`)

Resolve the instance with `LazyNumberInput.get(id)`:

```js
const qty = LazyNumberInput.get('seat-count');

if (qty) {
    qty.on('change', ({ value }) => console.log('Value:', value));

    qty.setValue(5);
    qty.stepUp(2); // 7
    qty.stepDown(); // 6
    console.log(qty.getValue());
    // qty.clear();
}
```

* `lazy-number-change` (`qty.on('change', fn)`) — Dispatched when the numeric value changes (`{ id, value }`).
