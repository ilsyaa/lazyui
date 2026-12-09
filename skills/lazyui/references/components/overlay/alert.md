---
title: Alert
description: Zero-component alert & confirmation modal (LazyAlert.confirm / choose / error / success) that adapts to desktop and mobile bottom sheets.
category: Overlay
component: <x-lazy::alert>
---

## Zero-Component JavaScript API (Primary)

Use `window.LazyAlert` directly from anywhere (including `onclick`, Alpine, or Livewire) without needing to write the `<x-lazy::alert>` Blade tag:

```js
// Delete confirmation (Promise<boolean>)
const confirmed = await LazyAlert.danger({
    title: 'Delete this project?',
    description: 'All data and deployment history will be permanently removed.',
    confirmText: 'Delete Project',
    cancelText: 'Cancel',
});

if (confirmed) {
    // proceed with delete action
}

// Multi-action choice (Promise<string|null>)
const method = await LazyAlert.choose({
    title: 'New Code',
    description: 'How do you want to receive your new verification code?',
    actions: [
        { label: 'Text message', value: 'sms' },
        { label: 'Call My Number', value: 'call' },
    ],
    cancelText: 'Cancel',
});

// Single-button alert (Error / Warning / Success / Info)
await LazyAlert.error({
    title: 'Authentication Error',
    description: 'It seems that your phone number does not support SMS. Please try again later.',
});

await LazyAlert.success({ title: 'Berhasil', description: 'Perubahan telah disimpan.' });
await LazyAlert.warning({ title: 'Perhatian', description: 'Kuota penyimpanan hampir penuh.' });
await LazyAlert.info({ title: 'Informasi', description: 'Pembaruan sistem tersedia.' });

// Programmatic control
LazyAlert.open('my-alert');
LazyAlert.close('my-alert');
LazyAlert.closeAll();
```

### `LazyAlert` Configuration Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `title` | `string` | `''` | Main alert title. |
| `description` | `string` | `''` | Descriptive text below the title. |
| `variant` | `'default'\|'info'\|'success'\|'warning'\|'danger'` | `'default'` | Controls icon color, top tint, and entrance animation. |
| `confirmText` | `string\|null` | `null` | Confirmation button label. |
| `cancelText` | `string\|null` | `null` | Cancel/close button label. |
| `actions` | `array` | `[]` | List of actions for `LazyAlert.choose()` (`[{ label, value, variant }]`). |
| `persistent` | `bool` | `false` | Optional: prevents closing on outside click/`Esc` and triggers an *attention focus* effect. |
| `icon` | `string\|null` | `null` | Custom SVG markup to replace the default icon. |

## Props `<x-lazy::alert>` (Optional Declarative)

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string\|null` | `auto` | Unique `<dialog>` ID for `LazyAlert.open(id)` / `LazyAlert.close(id)`. |
| `variant` | `'default'\|'info'\|'success'\|'warning'\|'danger'` | `'default'` | Hero icon color and subtle ambient tint at the top of the card. |
| `title` | `string\|null` | `null` | Alert title. |
| `description` | `string\|null` | `null` | Short description below the title. |
| `confirmText` | `string\|null` | `null` | Quick single action button (when not using a custom slot). |
| `cancelText` | `string\|null` | `null` | Separate cancel button below the main card. |
| `persistent` | `bool` | `false` | Prevents closing on backdrop click or `Esc`, and triggers an *attention focus* effect on the card. |
| `open` | `bool` | `false` | Automatically opens the alert when the page loads. |

## Events

* `lazy-alert-opened` — Fired after the alert finishes opening.
* `lazy-alert-closed` — Fired after the alert is closed.
* `lazy-alert-confirmed` — Fired when the `[data-lazy-alert-confirm]` button is clicked on a declarative alert.
