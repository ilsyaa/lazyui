---
title: Slider
description: Zero-dependency single-value and range slider component with pointer capture, marks, tooltips, and full keyboard accessibility.
category: Input
component: <x-lazy::slider>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Hidden input name (`name` for single, or `name[min]` & `name[max]` for range). |
| `id` | `string\|null` | `auto` | Unique element ID (auto-generated if omitted). |
| `label` | `string\|null` | `null` | Label above the slider. |
| `min` | `int\|float` | `0` | Minimum value bound. |
| `max` | `int\|float` | `100` | Maximum value bound. |
| `step` | `int\|float` | `1` | Step increment between values. |
| `value` | `int\|float\|array\|null` | `null` | Initial value (single number, or `[min, max]` / `['min' => ..., 'max' => ...]` for range). |
| `range` | `bool` | `false` | Enables dual-thumb mode for selecting a value range. |
| `showValue` | `bool` | `true` | Displays the active value on the right side of the label. |
| `prefix` | `string` | `''` | Text prefix in the value display and tooltip (e.g. `Rp ` or `$`). |
| `suffix` | `string` | `''` | Text suffix in the value display and tooltip (e.g. `%` or ` km`). |
| `tooltip` | `bool` | `true` | Displays a value tooltip above the thumb on hover/drag/focus. |
| `marks` | `bool\|array` | `false` | Displays scale labels below the track (`true` for 5 automatic marks, or a custom array). |
| `size` | `'sm'\|'md'\|'lg'` | `'md'` | Track thickness and thumb size. |
| `hint` | `string\|null` | `null` | Helper text below the slider. |
| `error` | `string\|null` | `null` | Custom error message (automatically falls back to `$errors->first($name)`). |
| `invalid` | `bool` | `false` | Manually marks the error state. |
| `disabled` | `bool` | `false` | Disables slider interaction. |

## JavaScript API & Events (`window.LazySlider`)

Resolve the instance with `LazySlider.get(id)`:

```js
const volume = LazySlider.get('volume');

if (volume) {
    volume.on('change', ({ value, min, max, range }) => {
        console.log('Slider:', { value, min, max, range });
    });

    volume.setValue(75);
    console.log('Current:', volume.getValue());
    // volume.reset();
}

LazySlider.get('price_range')?.setValue([200, 800]);
```
