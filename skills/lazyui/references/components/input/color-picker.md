---
title: Color Picker
description: Zero-dependency color picker component with a 2D HSV canvas, hue & alpha sliders, direct hex input, EyeDropper API, and preset swatches.
category: Input
component: <x-lazy::color-picker>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Hidden input name for form submission (`#RRGGBB` or `#RRGGBBAA`). |
| `id` | `string\|null` | `auto` | Unique element ID (automatically generated if omitted). |
| `label` | `string\|null` | `null` | Label above the color picker trigger. |
| `placeholder` | `string` | `'Select color...'` | Placeholder text when no color is selected. |
| `value` | `string\|null` | `null` | Initial hex value (`#RRGGBB`, `#RGB`, or `#RRGGBBAA`), automatically falls back to `old($name)`. |
| `swatches` | `bool\|array` | `true` | Display quick color swatches (`true` for the default palette, a hex array for custom swatches, or `false` to hide). |
| `alpha` | `bool` | `false` | Enable transparency / opacity slider (`#RRGGBBAA`). |
| `size` | `'xs'\|'sm'\|'md'\|'lg'` | `'md'` | Trigger size aligned with `<x-lazy::input>`, `<x-lazy::select>`, and `<x-lazy::date-picker>`. |
| `variant` | `'outline'\|'filled'` | `'outline'` | Visual style of the trigger. |
| `clearable` | `bool` | `true` | Show the clear button (`×`) when a color is selected. |
| `hint` | `string\|null` | `null` | Helper text below the trigger. |
| `error` | `string\|null` | `null` | Custom error message (automatically falls back to `$errors->first($name)`). |
| `invalid` | `bool` | `false` | Manually mark the input as being in an error state. |
| `disabled` | `bool` | `false` | Disable color picker interaction. |
| `required` | `bool` | `false` | Mark the field as required (`*` on label & `required` attribute). |

## JavaScript API & Events (`window.LazyColorPicker`)

Resolve the instance with `LazyColorPicker.get(id)` (plus `LazyColorPicker.closeAll()`):

```js
const picker = LazyColorPicker.get('brand_color');

if (picker) {
    picker.on('change', ({ value, hex, alpha }) => {
        console.log('Color:', { value, hex, alpha });
    });

    picker.setValue('#3B82F6');
    console.log('Current hex:', picker.getValue());
    // picker.open(); / picker.close(); / picker.clear();
}

LazyColorPicker.closeAll();
```
