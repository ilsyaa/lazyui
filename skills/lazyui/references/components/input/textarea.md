---
title: Textarea
description: Adaptive textarea component with auto-resize, character counter, clear/copy buttons, and an actions slot for prompts or comments.
category: Input
component: <x-lazy::textarea>
---

# Textarea

The **Textarea** component complements `<x-lazy::input>` for multi-line text input with consistent surface styles (`shadow`, `border`, `flat`), automatic validation, content-height auto-resize, a character counter, and an `actions` slot for composer bars.

## Installation

```bash
php artisan lazy:component textarea
```

Published files:
* `resources/views/lazy-components/textarea/index.blade.php`
* `resources/js/lazy/components/textarea.js`
* `resources/css/lazy/components/textarea.css`

---

## Basic Usage

```blade
<x-lazy::textarea
    name="bio"
    label="Bio"
    label-trailing="Optional"
    placeholder="Write a short introduction about your role..."
    hint="Visible on your public workspace profile."
/>
```

---

## Variations

### Auto-Resize & Character Counter

```blade
<x-lazy::textarea
    label="Release summary"
    resize="auto"
    maxlength="280"
    show-count
    placeholder="Describe what changed in this release..."
/>
```

### Filled Variant, Clearable & Copyable

```blade
<x-lazy::textarea
    variant="filled"
    label="System prompt"
    clearable
    copyable
    value="Summarize deployment logs and highlight failing health checks."
/>
```

### With `actions` Slot (Composer)

```blade
<x-lazy::textarea
    label="Comment"
    resize="auto"
    rows="2"
    placeholder="Leave feedback for the team..."
>
    <x-slot:actions>
        <span class="text-xs text-muted">Markdown supported</span>
        <x-lazy::button size="xs">Post Comment</x-lazy::button>
    </x-slot:actions>
</x-lazy::textarea>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Field name; automatically checks `$errors->first($name)` if `error` is not set manually. |
| `id` | `string\|null` | `auto` | Textarea ID (auto-generated when `label` is present). |
| `label` | `string\|null` | `null` | Label above the textarea (optional). |
| `labelTrailing` | `string\|null` | `null` | Text/slot on the right side of the label row. |
| `hint` | `string\|null` | `null` | Helper text below the textarea. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `value` | `string\|null` | `null` | Initial value (can also be passed via the default `$slot`). |
| `size` | `string` | `'md'` | `sm`, `md`, `lg`. |
| `variant` | `string` | `'outline'` | `outline` or `filled`. |
| `rows` | `int` | `3` | Initial number of rows. |
| `resize` | `string` | `'vertical'` | `vertical`, `horizontal`, `both`, `none`, or `auto` (grows automatically). |
| `maxlength` | `int\|null` | `null` | Maximum character limit. |
| `showCount` | `bool` | `false` | Show a real-time character counter below the textarea. |
| `clearable` | `bool` | `false` | Show a clear (`×`) button in the top-right corner when filled. |
| `copyable` | `bool` | `false` | Show a button to copy the text to the clipboard. |
| `invalid` | `bool` | `false` | Force error state appearance. |
| `disabled` | `bool` | `false` | Disable the textarea. |
| `readonly` | `bool` | `false` | Read-only mode. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

---

## Slots

| Slot | Description |
| :--- | :--- |
| `default` | Initial text value inside `<textarea>`. |
| `labelTrailing` | Content on the right side of the label. |
| `actions` | Action toolbar at the bottom inside the textarea box. |
