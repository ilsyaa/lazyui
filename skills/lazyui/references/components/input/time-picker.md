---
title: Time Picker
description: Zero-dependency time picker component with hour/minute/second columns, 24h & 12h formats, step intervals, min/max bounds, and quick presets.
category: Input
component: <x-lazy::time-picker>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Hidden input name for form submission (always submitted in 24h `HH:mm` / `HH:mm:ss` format). |
| `id` | `string\|null` | `auto` | Unique element ID (auto-generated if omitted). |
| `label` | `string\|null` | `null` | Label above the time picker trigger. |
| `placeholder` | `string` | `'Select time...'` | Placeholder text when no time is selected. |
| `value` | `string\|null` | `null` | Initial value (`HH:mm` or `HH:mm:ss`), automatically falls back to `old($name)`. |
| `format` | `'24h'\|'12h'` | `'24h'` | Display format on the trigger and hour column (`24h` or `12h` AM/PM). |
| `seconds` | `bool` | `false` | Shows the seconds column (`HH:mm:ss`). |
| `step` | `int` | `1` | Minute interval in the option list (`1`, `5`, `10`, `15`, `30`). |
| `min` | `string\|null` | `null` | Minimum allowed time (`HH:mm`). |
| `max` | `string\|null` | `null` | Maximum allowed time (`HH:mm`). |
| `presets` | `bool\|array` | `false` | Displays a quick preset bar (`true` for default presets or a custom array). |
| `size` | `'xs'\|'sm'\|'md'\|'lg'` | `'md'` | Trigger size aligned with `<x-lazy::input>`, `<x-lazy::select>`, and `<x-lazy::date-picker>`. |
| `variant` | `'outline'\|'filled'` | `'outline'` | Visual style of the trigger. |
| `clearable` | `bool` | `true` | Shows a clear (`×`) button when a time is selected. |
| `hint` | `string\|null` | `null` | Helper text below the trigger. |
| `error` | `string\|null` | `null` | Custom error message (automatically falls back to `$errors->first($name)`). |
| `invalid` | `bool` | `false` | Manually marks the input in an error state. |
| `disabled` | `bool` | `false` | Disables time picker interaction. |
| `required` | `bool` | `false` | Marks the field as required (`*` on label & `required` attribute). |

## JavaScript API & Events (`window.LazyTimePicker`)

Resolve the instance with `LazyTimePicker.get(id)` (plus `LazyTimePicker.closeAll()`):

```js
const picker = LazyTimePicker.get('start_time');

if (picker) {
    picker.on('change', ({ value, formatted, format }) => {
        console.log('Time:', { value, formatted, format });
    });

    picker.setValue('09:30');
    console.log('Current time:', picker.getValue());
    // picker.open(); / picker.close(); / picker.clear();
}

LazyTimePicker.closeAll();
```
