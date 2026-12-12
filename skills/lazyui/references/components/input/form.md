---
title: Form
description: Structured HTML form wrapper with automatic CSRF & method spoofing, multi-submit button support, safe disable-on-submit locking, validation summary, and layout sub-components.
category: Input
component: <x-lazy::form>
---

# Form

The **Form** component wraps the native HTML `<form>` element so you do not have to repeat `@csrf`, `@method(...)`, `enctype="multipart/form-data"`, double-submit protection, or layout boilerplate across your Laravel and Livewire views.

## Installation

```bash
php artisan lazy:component form
```

Published files:
* `resources/views/lazy-components/form/index.blade.php`
* `resources/views/lazy-components/form/section.blade.php`
* `resources/views/lazy-components/form/grid.blade.php`
* `resources/views/lazy-components/form/actions.blade.php`
* `resources/js/lazy/components/form.js`
* `resources/css/lazy/components/form.css`

---

## Basic Usage

```blade
<x-lazy::form :action="route('profile.update')" method="PATCH" files error-summary>
    <x-lazy::form.grid cols="2">
        <x-lazy::input name="first_name" label="First name" required />
        <x-lazy::input name="last_name" label="Last name" required />
    </x-lazy::form.grid>

    <x-lazy::input type="email" name="email" label="Email address" required />

    <x-lazy::form.actions divided>
        <x-lazy::button type="reset" variant="ghost">Reset</x-lazy::button>
        <x-lazy::button type="submit">Save changes</x-lazy::button>
    </x-lazy::form.actions>
</x-lazy::form>
```

---

## Multi-Submit Buttons (`Save & Stay` vs `Save & Exit`) & `disable-on-submit`

When a form has two submit buttons with different outcomes (for example `name="intent" value="stay"` and `name="intent" value="exit"`), disabling the button synchronously inside a `submit` handler causes browsers to omit the clicked button's value from the HTTP payload. Similarly, synchronously disabling `<input>` elements prevents their values from being submitted.

`<x-lazy::form>` solves both automatically in `form.js`:
1. Mirrors `event.submitter` (`name` + `value`) into a hidden input before locking controls.
2. Sets `data-submitting="true"` & `aria-busy="true"` immediately to block double-clicks.
3. Defers native `disabled = true` until the next tick (`setTimeout(..., 0)`), after the browser constructs the native request payload.
4. Automatically restores controls on browser `pageshow` (bfcache) or after a Livewire commit completes.

```blade
<x-lazy::form :action="route('posts.update', $post)" method="PATCH" disable-on-submit>
    <x-lazy::input name="title" label="Post title" required />
    <x-lazy::textarea name="body" label="Content" rows="4" />

    <x-lazy::form.actions divided>
        <x-lazy::button type="submit" name="intent" value="stay" variant="outline">
            Save &amp; Stay
        </x-lazy::button>
        <x-lazy::button type="submit" name="intent" value="exit">
            Save &amp; Exit
        </x-lazy::button>
    </x-lazy::form.actions>
</x-lazy::form>
```

In your Laravel controller:

```php
public function update(UpdatePostRequest $request, Post $post): RedirectResponse
{
    $post->update($request->validated());

    if ($request->input('intent') === 'stay') {
        return back()->with('status', 'Saved.');
    }

    return to_route('posts.index')->with('status', 'Saved.');
}
```

---

## Sectioned Settings Layout (`<x-lazy::form.section>`)

Use `aside` for a classic 2-column settings layout (title & description on the left, fields on the right).

```blade
<x-lazy::form :action="route('settings.update')" method="PUT">
    <x-lazy::form.section
        title="Workspace profile"
        description="Public identity shown on invoices and team invitations."
        aside
        divided
    >
        <x-lazy::input name="workspace_name" label="Workspace name" />
        <x-lazy::input name="support_email" type="email" label="Support email" />
    </x-lazy::form.section>

    <x-lazy::form.section
        title="Regional preferences"
        description="Default locale and currency formatting."
        aside
    >
        <x-lazy::form.grid cols="2">
            <x-lazy::input name="timezone" label="Timezone" value="Asia/Jakarta" />
            <x-lazy::input name="currency" label="Currency" value="IDR" />
        </x-lazy::form.grid>
    </x-lazy::form.section>

    <x-lazy::form.actions divided>
        <x-lazy::button type="submit">Update settings</x-lazy::button>
    </x-lazy::form.actions>
</x-lazy::form>
```

---

## Props

### `<x-lazy::form>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `method` | `string` | `'POST'` | HTTP verb (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`). Automatically adds `@method(...)` spoofing for `PUT`, `PATCH`, and `DELETE`. |
| `action` | `?string` | `null` | Form submission URL or route. Omit when using `wire:submit`. |
| `csrf` | `bool` | `true` | Automatically inserts `@csrf` for non-`GET` forms. |
| `files` | `bool` | `false` | Adds `enctype="multipart/form-data"` for file uploads. |
| `ajax` | `bool` | `false` | Submits via `fetch()` (`Accept: application/json`), passes parsed backend JSON into `after-submit` (`detail.response`, `detail.httpStatus`), follows `response.redirect` when returned, renders inline field errors by default (`error-mode="input"`), and populates `error-summary` when enabled. |
| `toast` | `bool\|string` | `false` | Connects `ajax` forms to `LazyToast`: `true` / `'input'` *(loading & success toast, keeps inline input errors)*, `'summary'` *(single concise toast with error count)*, `'first'` *(only the first validation error in a toast)*, or `'each'` *(one separate toast per specific error)*. |
| `novalidate` | `bool` | `false` | Disables native browser validation popups. |
| `spacing` | `string` | `'md'` | Vertical spacing between children: `none`, `sm`, `md`, `lg`. |
| `prevent-double-submit` | `bool` | `true` | Blocks repeat submits and disables submit buttons while in flight. |
| `disable-on-submit` | `bool` | `false` | Disables all form controls and LazyUI widgets while submitting (safely deferred so payloads still submit). |
| `confirm` | `?string` | `null` | Confirmation message shown before submitting. Uses `LazyAlert.confirm` automatically if installed, falling back to `window.confirm`. |
| `confirm-title` | `?string` | `null` | Optional dialog heading when using `LazyAlert` confirmation. |
| `confirm-variant` | `?string` | `null` | Optional `LazyAlert` variant (`default`, `danger`, `warning`, `info`, `success`). Defaults to `danger` for `DELETE` forms. |
| `error-summary` | `bool` | `false` | Renders an inline validation error summary banner when `$errors->any()`. |
| `error-title` | `string` | `'Please fix the following errors:'` | Heading text for the validation error summary banner. |
| `error-bag` | `string` | `'default'` | Named Laravel `MessageBag` used by `error-summary`. |

### `<x-lazy::form.section>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `title` | `?string` | `null` | Section heading. |
| `description` | `?string` | `null` | Supporting description below the heading. |
| `aside` | `bool` | `false` | Uses a responsive 2-column layout (`md:grid-cols-12`) with heading on the left. |
| `divided` | `bool` | `false` | Adds a bottom border divider between consecutive sections. |

### `<x-lazy::form.grid>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `cols` | `int\|string` | `2` | Responsive column count (`1`, `2`, `3`, or `4`). |
| `gap` | `string` | `'md'` | Grid spacing (`sm`, `md`, `lg`). |

### `<x-lazy::form.actions>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `align` | `string` | `'end'` | Horizontal alignment: `start`, `center`, `end`, `between`. |
| `divided` | `bool` | `false` | Adds a subtle top divider above the action buttons. |

---

## Lifecycle Events & `LazyAlert` / `LazyToast` Integration

`<x-lazy::form>` emits a single unified **`lazy-form`** event with `detail.type` so you can track every lifecycle state from one listener via **`LazyForm.get('form-id')?.on(...)`**:

| `type` | Cancelable | Extra `detail` fields | When it fires |
| :--- | :--- | :--- | :--- |
| `'before-submit'` | Yes | `event`, `formData` | Before confirmation & locking. Call `e.preventDefault()` or return `false` to cancel. |
| `'cancelled'` | No | `reason` (`'before-submit'` \| `'confirm'`) | When `before-submit` cancels or user cancels the confirmation dialog. |
| `'submitting'` | No | `event`, `formData`, `finish`, `reset` | Right as submission begins and controls lock. Call `detail.event.preventDefault()` for custom `fetch`, then `detail.finish()`. |
| `'after-submit'` | No | `{ status, httpStatus, response, errors, error }` | When an `ajax` request completes, Livewire finishes its commit, or `detail.finish(...)` / `form.finish(...)` is called. |
| `'reset'` | No | `reason` | When `form.reset()` unlocks the form or a native reset button is clicked. |

### Example: Wiring `LazyToast` with `LazyForm.get('id').on(...)`

```js
const form = LazyForm.get('post-editor-form');
let loadingToast = null;

if (form) {
    const off = form.on((type, detail) => {
        if (type === 'submitting') {
            loadingToast = window.LazyToast?.loading(
                detail.intent === 'stay' ? 'Saving draft...' : 'Saving & exiting...',
            );
        }

        if (type === 'after-submit') {
            if (detail.status === 'success') {
                loadingToast?.success('Changes saved.');
            } else {
                loadingToast?.error('Failed to save changes.');
            }
            loadingToast = null;
        }

        if (type === 'cancelled') {
            window.LazyToast?.info('Action cancelled.');
        }
    });
}
```

You can also listen to a specific type directly with `LazyForm.get('post-editor-form')?.on('submitting', (detail) => ...)`.

---

## JavaScript API (`window.LazyForm`)

```js
const form = LazyForm.get('my-form-id'); // or pass an HTMLFormElement

if (form) {
    const off = form.on((type, detail) => { /* ... */ });
    form.setAction('/users/42').setMethod('PUT').fill({ name: 'Nadia', role: 'Admin' });
    form.clear({ role: 'Member', status: 'active' });
    form.finish({ status: 'success', response });
    form.reset();
}

// Page-wide recovery helper
LazyForm.resetAll();
```
