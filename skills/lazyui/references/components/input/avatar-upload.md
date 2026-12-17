---
title: Avatar Upload
description: Zero-dependency profile photo and workspace icon picker with instant preview, drag & drop, initials fallback, circular progress ring, and support for Standard Forms, Livewire wire:model, and S3/R2 Presigned PUT uploads.
category: Input
component: <x-lazy::avatar-upload>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Form field name (also resolves `$errors->first($name)`). In `presignUrl` mode, placed on the hidden key/URL input. |
| `id` | `string\|null` | `auto` | Unique root element ID for `LazyAvatarUpload.get(id)`. |
| `label` | `string\|null` | `null` | Field label above the control. |
| `labelTrailing` | `string\|null` | `null` | Right-aligned label metadata (also supported as a named slot). |
| `src` / `value` | `string\|null` | `null` | Existing avatar image URL (e.g. `$user->avatar_url`). |
| `nameFallback` | `string\|null` | `null` | Name used to compute 2-letter initials fallback when empty. |
| `size` | `'sm'\|'md'\|'lg'\|'xl'\|'2xl'` | `'lg'` | Avatar frame size (`40px` to `96px`). |
| `shape` | `'circle'\|'square'` | `'circle'` | Circular or squircle frame. |
| `variant` | `'default'\|'compact'` | `'default'` | `default` includes side Upload/Change & Remove buttons; `compact` shows only the interactive frame + corner remove badge. |
| `accept` | `string` | `'image/png,image/jpeg,image/webp'` | Accepted MIME types / extensions validated client-side & natively. |
| `maxSize` | `string\|null` | `'2MB'` | Max file size (`500KB`, `2MB`, etc.) validated client-side. |
| `presignUrl` | `string\|null` | `null` | Direct S3/R2 presigned PUT endpoint (`POST { filename, content_type, size }` → `{ url, key?, public_url?, headers? }`). |
| `removeName` | `string\|null` | `null` | Hidden input name set to `'1'` when an existing image is removed in standard form mode (defaults to `remove_{name}` when `src`/`value` is set). |
| `uploadLabel` | `string\|null` | `null` | Custom upload button text (defaults to `Upload` when empty, `Change` when filled). |
| `uploadingLabel` | `string` | `'Uploading...'` | Button text shown alongside the spinner while a presigned PUT or Livewire upload is in progress. |
| `removeLabel` | `string` | `'Remove'` | Remove button text / aria-label. |
| `hint` / `error` | `string\|null` | `null` | Helper or validation error message (`invalid`, `disabled`, `required` also supported). |

## JavaScript API & Events (`window.LazyAvatarUpload`)

Resolve the live instance via `LazyAvatarUpload.get(id)`:

```js
const avatar = LazyAvatarUpload.get('profile-avatar');

if (avatar) {
    avatar.on('uploaded', ({ key, url, file }) => {
        console.log('Uploaded:', { key, url });
    });

    avatar.on('change', ({ file, url, mode }) => {
        console.log('Changed:', { file, url, mode });
    });

    avatar.on('remove', ({ previousValue }) => {
        console.log('Removed:', previousValue);
    });

    avatar.on('error', ({ message, file }) => {
        window.LazyToast?.error('Upload failed', message);
    });

    // avatar.open(); / avatar.clear(); / avatar.setUrl('https://...');
}
```

## Presigned S3 / R2 Upload Contract (`presignUrl`)

When `presign-url` is provided, the component:
1. Sends `POST {presignUrl}` with CSRF token and JSON `{ filename, content_type, size }`.
2. Expects JSON `{ url, key?, public_url?, headers? }`.
3. Streams the file via `XMLHttpRequest` `PUT` to `data.url` (with circular progress ring + button spinner), then writes `data.key || data.public_url || data.url` to a hidden input named after `name` (leaving the native file input unnamed).
