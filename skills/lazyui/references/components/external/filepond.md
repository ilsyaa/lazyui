---
title: FilePond
description: FilePond-based file upload component with image preview, type & size validation, drag-and-drop reordering, existing files + baseUrl, Livewire wire:model, and Direct R2/S3 Presigned URLs.
category: External
component: <x-lazy::filepond>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Input name (`name` for single, automatically `name[]` when `multiple` is enabled). |
| `id` | `string\|null` | `auto` | Unique element ID. |
| `label` | `string\|null` | `null` | Label above FilePond. |
| `labelTrailing` | `string\|null` | `null` | Additional text on the right side of the label. |
| `multiple` | `bool` | `false` | Allow selecting more than one file. |
| `accept` | `string\|null` | `null` | Accepted MIME types list (e.g., `'image/png,image/jpeg,application/pdf'`). |
| `maxSize` | `string\|null` | `null` | Per-file size limit in FilePond format (e.g., `'2MB'`, `'500KB'`). |
| `maxFiles` | `int\|null` | `null` | Maximum number of files when `multiple` is enabled. |
| `reorderable` | `bool` | `false` | Enable drag-and-drop to reorder the file list. |
| `existing` | `string\|array` | `[]` | Existing file paths/keys or URLs (FilePond style, e.g., `['uploads/a.jpg', 'uploads/b.jpg']`). |
| `baseUrl` | `string\|null` | `null` | Base URL for loading previews of existing files (e.g., `Storage::disk('r2')->url('')` or `'/storage'`). |
| `presignUrl` | `string\|null` | `null` | Backend endpoint returning `{ url, key, headers? }` for direct `PUT` uploads to R2/S3. |
| `placeholder` | `string\|null` | `null` | Custom text for the FilePond drop area. |
| `hint` | `string\|null` | `null` | Helper text below the component. |
| `error` | `string\|null` | `null` | Custom error message (falls back to `$errors->first($name)`). |
| `invalid` | `bool` | `false` | Manually mark the error state. |
| `disabled` | `bool` | `false` | Disable FilePond interaction. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

## Direct R2 / S3 Presigned URL

When `presign-url` is provided, FilePond automatically sends a `POST` JSON request `{ filename, content_type, size }` (with `X-CSRF-TOKEN`), then uploads directly to R2/S3 via `PUT` with FilePond's built-in progress bar and stores `key` as the form value:

```php
Route::post('/uploads/presign', function (Request $request) {
    $key = 'uploads/' . Str::uuid() . '-' . basename($request->string('filename'));
    $result = Storage::disk('r2')->temporaryUploadUrl($key, now()->addMinutes(10));

    return response()->json([
        'url' => $result['url'],
        'headers' => $result['headers'],
        'key' => $key,
    ]);
})->name('uploads.presign');
```

## Edit Mode & Repeated Updates Without Refresh (Livewire / AJAX)

After `save()` succeeds in Livewire or AJAX without a page refresh, re-sync the `existing` list so newly uploaded files are not re-uploaded or lost when the user clicks **Update** again:

```php
// From Livewire PHP
$this->dispatch('lazy-fileupload-sync', id: 'gallery_upload', existing: $this->existingPaths);
```

Or directly from JavaScript:

```js
LazyFileUpload.get('gallery_upload')?.setExisting(['uploads/a.jpg', 'uploads/b.jpg']);
```

## JavaScript API & Events (`window.LazyFileUpload`)

Resolve the wrapper instance with `LazyFileUpload.get(id)`. Access the underlying native FilePond instance via `upload.pond` (or `upload.getPond()`):

```js
const upload = LazyFileUpload.get('gallery_upload');

if (upload) {
    upload.on('uploaded', ({ key, file }) => console.log('Uploaded:', key, file.name));
    upload.on('change', ({ files }) => console.log('Files count:', files.length));

    console.log(upload.getFiles()); // Array<File>
    upload.setExisting(['uploads/a.jpg']);
    // upload.clear();

    // Native FilePond API
    upload.pond?.processFiles();
}
```

* `lazy-fileupload-change` (`upload.on('change', fn)`) — `{ files }` whenever the file list changes.
* `lazy-fileupload-reorder` (`upload.on('reorder', fn)`) — `{ files }` when the file order changes.
* `lazy-fileupload-uploaded` (`upload.on('uploaded', fn)`) — `{ key, file }` when a presigned `PUT` upload completes.
* `lazy-fileupload-revert` (`upload.on('revert', fn)`) — `{ key }` when a presigned file is reverted/removed.
* `lazy-fileupload-remove-existing` (`upload.on('remove-existing', fn)`) — `{ source }` when an existing file is removed.
