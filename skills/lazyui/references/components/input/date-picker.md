---
title: Date Picker
description: Zero-dependency date picker component with single, range, and multiple modes, quick month/year switcher, presets, and automatic ISO formatting.
category: Input
component: <x-lazy::date-picker>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Hidden input name for form submission. |
| `id` | `string\|null` | `auto` | Unique element ID (automatically generated if omitted). |
| `label` | `string\|null` | `null` | Label above the date picker trigger. |
| `placeholder` | `string` | `'Select date...'` | Placeholder text when no date is selected. |
| `value` | `string\|array\|null` | `null` | Initial value (ISO `YYYY-MM-DD`, `"start to end"` for range, or array/CSV for multiple). |
| `mode` | `'single'\|'range'\|'multiple'` | `'single'` | Date selection mode. |
| `min` | `string\|null` | `null` | Minimum selectable date (`YYYY-MM-DD`). |
| `max` | `string\|null` | `null` | Maximum selectable date (`YYYY-MM-DD`). |
| `disabledDates` | `array\|string` | `[]` | List of disabled dates (`YYYY-MM-DD`). |
| `disableWeekends` | `bool` | `false` | Disable Saturdays and Sundays. |
| `presets` | `bool\|array` | `false` | Display quick preset sidebar (`true` for built-in presets or a custom array). |
| `locale` | `string` | `'id-ID'` | `Intl.DateTimeFormat` locale for month/day labels and display formatting. |
| `time` | `bool` | `false` | Enable hour & minute picker (DateTime mode, outputs `YYYY-MM-DD HH:mm`). |
| `timeFormat` | `'24h'\|'12h'` | `'24h'` | Hour display format in DateTime mode (`24h` or `12h` AM/PM). |
| `timeStep` | `int` | `1` | Minute interval in DateTime mode (`1`, `5`, `15`, `30`). |
| `firstDay` | `int` | `1` | First day of the week (`0` = Sunday, `1` = Monday). |
| `size` | `'xs'\|'sm'\|'md'\|'lg'` | `'md'` | Trigger size aligned with `<x-lazy::input>` and `<x-lazy::button>`. |
| `variant` | `'outline'\|'filled'` | `'outline'` | Visual style of the trigger. |
| `clearable` | `bool` | `true` | Show the clear button (`x`) when a date is selected. |
| `hint` | `string\|null` | `null` | Helper text below the trigger. |
| `error` | `string\|null` | `null` | Custom error message (automatically falls back to `$errors->first($name)`). |
| `invalid` | `bool` | `false` | Manually mark the input as being in an error state. |
| `disabled` | `bool` | `false` | Disable date picker interaction. |
| `required` | `bool` | `false` | Mark the field as required (`*` on label & `required` attribute). |
| `placement` | `string` | `'bottom-start'` | Calendar popover placement. |

## JavaScript API & Events (`window.LazyDatePicker`)

Resolve the instance with `LazyDatePicker.get(id)` (plus `LazyDatePicker.closeAll()`):

```js
const picker = LazyDatePicker.get('event_date');

if (picker) {
    picker.on('change', ({ mode, value }) => {
        console.log('Date:', { mode, value });
    });

    picker.setValue('2026-08-17');
    console.log('Current value:', picker.getValue());
    // picker.open(); / picker.close(); / picker.clear();
}

LazyDatePicker.closeAll();
```
