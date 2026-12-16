---
title: Autocomplete
description: Text input with automatic suggestions, matching word highlight, free-text mode, strict mode, multi-tag with commas (,), large datasets, and async remote search.
category: Input
component: <x-lazy::autocomplete>
---

# Autocomplete

The **Autocomplete** component uses a text `<input>` as the primary trigger to display real-time suggestions as the user types. Supports **free-text** *(default)*, **`strict`**, and **`multiple`** (tag/chip input with comma `,`, `Enter`, and `Backspace` delimiters).

## Installation

```bash
php artisan lazy:component autocomplete
```

Published files:
* `resources/views/lazy-components/autocomplete/index.blade.php`
* `resources/views/lazy-components/autocomplete/option.blade.php`
* `resources/js/lazy/components/autocomplete.js`
* `resources/css/lazy/components/autocomplete.css`

---

## Basic Usage

```blade
<x-lazy::autocomplete
    name="city"
    label="City"
    placeholder="Type a city name..."
    :options="['Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Denpasar', 'Makassar']"
    clearable
/>
```

---

## Variations

### Multiple Tags with Comma (`,`) + Suggestions

Enable `multiple` to turn the input into a tag/chip autocomplete. Users can pick from the suggestions list, type and press **comma (`,`)** or **`Enter`**, paste a comma-separated list of text, and press **`Backspace`** when the input is empty to remove the last chip.

```blade
<x-lazy::autocomplete
    name="tags"
    label="Tags"
    multiple
    separator=","
    clearable
    placeholder="Type or pick tags, separate with comma..."
    :options="['laravel', 'livewire', 'tailwind', 'alpine', 'postgresql', 'redis']"
    :value="old('tags', ['laravel', 'livewire'])"
/>
```

> To restrict users to only selecting tags from the list (rejecting new tags), add the `strict` prop (or `:allow-custom="false"`).

### Rich Suggestions (Image SVG, Icon & Description)

```blade
<x-lazy::autocomplete
    label="Framework"
    placeholder="Search framework..."
    :options="$stackOptions"
    clearable
/>
```

### Strict Mode & Minimum Characters (`min-chars`)

```blade
<x-lazy::autocomplete
    label="Country (Strict)"
    strict
    :options="['Indonesia', 'Singapore', 'Japan', 'Germany']"
    placeholder="Must pick a valid country..."
/>

<x-lazy::autocomplete
    label="Search (Min 2 chars)"
    :min-chars="2"
    :open-on-focus="false"
    :options="$cities"
    placeholder="Type at least 2 characters..."
/>
```

### Async Remote Suggestions (`src`)

```blade
<x-lazy::autocomplete
    name="recipient_emails"
    label="Invite emails"
    multiple
    src="/api/users/search"
    placeholder="Type name or email, separate with comma..."
/>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Field name (automatically becomes `name[]` when `multiple` is enabled); automatically reads `old()` & `$errors`. |
| `id` | `string\|null` | `auto` | Unique input ID. |
| `label` | `string\|null` | `null` | Optional label above the input. |
| `labelTrailing` | `string\|null` | `null` | Text/slot on the right side of the label row. |
| `hint` | `string\|null` | `null` | Helper text below the input. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `placeholder` | `string` | `'Type to search...'` | Input placeholder. |
| `value` | `string\|array\|null` | `null` | Initial value (string for single, array for `multiple`). |
| `options` | `array` | `[]` | Array of strings, associative array, or list of `[['value', 'label', 'description', 'icon', 'image', 'disabled']]`. |
| `size` | `string` | `'md'` | `xs`, `sm`, `md`, `lg`. |
| `variant` | `string` | `'outline'` | `outline` or `filled`. |
| `prefix` / `suffix` | `string\|null` | `null` | Prefix or suffix text/slot inside the input. |
| `kbd` | `string\|null` | `null` | Keycap shortcut on the right side (e.g., `⌘K`). |
| `minChars` | `int` | `0` | Minimum characters required before suggestions appear. |
| `openOnFocus` | `bool` | `true` | Automatically show suggestions when the input receives focus. |
| `strict` | `bool` | `false` | Reject free text; requires selecting from the options list. |
| `multiple` | `bool` | `false` | Multi-tag/chip mode with inline input. |
| `separator` | `string\|null` | `','` | Delimiter character to immediately convert typed text into a chip (e.g., `,` or `;`). |
| `allowCustom` | `bool` | `true` | Allow creating new tags outside the suggestions list in `multiple` mode (automatically `false` when `strict` is enabled). |
| `highlight` | `bool` | `true` | Highlight text matching the query. |
| `clearable` | `bool` | `false` | Show the clear button (`×`). |
| `src` | `string\|null` | `null` | JSON endpoint URL (`GET ?q=...`) for remote suggestions. |
| `maxRender` | `int` | `80` | Maximum number of option DOM elements rendered at once. |
| `loadingText` | `string` | `'Loading options...'` | Text displayed inside the dropdown body while remote suggestions are loading. |
| `emptyText` | `string` | `'No suggestions found'` | Text displayed when no matching suggestions are found. |
| `invalid` | `bool` | `false` | Force the error state. |
| `disabled` | `bool` | `false` | Disable the input. |
| `readonly` | `bool` | `false` | Read-only mode. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

---

## JavaScript API & Events (`window.LazyAutocomplete`)

Always resolve the instance with `LazyAutocomplete.get(id)` (plus `LazyAutocomplete.closeAll()`):

```js
const ac = LazyAutocomplete.get('my-autocomplete');

if (ac) {
    ac.on('change', (detail) => console.log('Changed:', detail));
    ac.on('search', ({ query }) => console.log('Query:', query));

    ac.setOptions([{ value: 'jkt', label: 'Jakarta' }]);
    ac.setValue(['laravel', 'tailwind']);
    console.log(ac.getValue());
    ac.open();
}

LazyAutocomplete.closeAll();
```

* `lazy-autocomplete-change` (`ac.on('change', fn)`) — Dispatched when the selection/tags change.
* `lazy-autocomplete-search` (`ac.on('search', fn)`) — Dispatched when the query changes (`{ query }`).
