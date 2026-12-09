---
title: Toast
description: Non-blocking notifications with spring animations, a fluent handle for loading → success/error, automatic Laravel session flash support, and Livewire dispatch.
category: Overlay
component: <x-lazy::toast>
---

# Toast

The **Toast** component (`<x-lazy::toast>`) displays brief floating notifications at the corner or center of the screen with spring animations, pause-on-hover, Laravel session flash support, and a `window.LazyToast` API that returns a **fluent handle** (`t.success(...)`, `t.error(...)`, `t.dismiss()`).

## Installation

```bash
php artisan lazy:component toast
```

Published files:
* `resources/views/lazy-components/toast/index.blade.php`
* `resources/js/lazy/components/toast.js`
* `resources/css/lazy/components/toast.css`

---

## Initial Setup

Place `<x-lazy::toast />` once in your main layout (for example, in `layouts/app.blade.php`):

```blade
<x-lazy::toast position="bottom-right" :duration="4000" :max="4" />
```

---

## Basic Usage

Call it from JavaScript anywhere:

```js
LazyToast.success('Deployment published', {
    description: 'Release v2.4.1 is now live across all regions.',
    duration: 6000, // override duration for this toast (ms), or 0 for persistent
});

// Numeric shorthand directly as the second argument:
LazyToast.info('Quick notice', 1500);

LazyToast.error('Build failed', {
    description: 'Check runtime logs for details.',
});
```

---

## Loading Handle & Promise

### Using a Handle Variable (`LazyToast.loading()`)
Store the return value of `LazyToast.loading(...)` in a variable, then update its state when the async operation finishes:

```js
const toast = LazyToast.loading('Deploying build...');

try {
    await fetch('/api/deploy', { method: 'POST' });
    toast.success('Deployed!', { description: 'Live on production.' });
} catch {
    toast.error('Deploy failed', { description: 'Please retry in a moment.' });
}
```

Available methods on the handle:
* `toast.success(title, options?)`
* `toast.error(title, options?)`
* `toast.warning(title, options?)`
* `toast.info(title, options?)`
* `toast.update({ title, description, variant, ... })`
* `toast.dismiss()`

### Using `LazyToast.promise()`

```js
LazyToast.promise(fetch('/api/sync'), {
    loading: 'Syncing repository...',
    success: 'Repository synced',
    error: 'Sync failed',
});
```

---

## Laravel Session Flash & Livewire

### From a Laravel Controller
```php
return back()->with('lazy-toast-success', 'Workspace settings updated.');
// Supported keys: 'lazy-toast', 'lazy-toast-success', 'lazy-toast-error', 'lazy-toast-warning', 'lazy-toast-info'
```

### From Livewire
```php
$this->dispatch('lazy-toast',
    title: 'Saved!',
    description: 'Your profile has been updated.',
    variant: 'success',
);
```

---

## Props `<x-lazy::toast>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `position` | `string` | `'bottom-right'` | `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, `bottom-right`. |
| `duration` | `int` | `4000` | Default auto-dismiss duration in ms (`0` = never auto-dismiss). |
| `max` | `int` | `4` | Maximum number of toasts visible at once. |
| `flash` | `bool` | `true` | Automatically displays Laravel `session()` flash messages (`lazy-toast`, `lazy-toast-success`, `lazy-toast-error`, `lazy-toast-warning`, `lazy-toast-info`). |
| `pauseOnHover` | `bool` | `false` | Pauses the timer and duration bar when hovering over a toast. |

## `window.LazyToast` API

* `LazyToast.show({ title, description, variant, duration, action, dismissible })`
* `LazyToast.success(title, opts?)` / `error` / `warning` / `info` / `loading`
* `LazyToast.update(id, patch)`
* `LazyToast.promise(promiseOrFn, { loading, success, error })`
* `LazyToast.dismiss(id?)` / `LazyToast.clear()`
* `LazyToast.setPosition(position)`
