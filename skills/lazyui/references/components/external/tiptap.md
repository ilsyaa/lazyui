---
title: Tiptap (Rich Editor)
description: Headless Tiptap v3 rich text editor with Simple Editor UI, PHP-controlled tools & extensions, inline Image Upload/URL blocks, server-side HTML sanitizer, and Livewire wire:model sync.
category: External
component: <x-lazy::tiptap>
---

# Tiptap (Rich Editor)

The **Tiptap** component (`<x-lazy::tiptap>`) wraps **Tiptap v3** with a native LazyUI Simple Editor interface (floating heading/list dropdowns, highlight color swatches, floating link pill, inline image upload/URL block, find & replace, and fullscreen mode), full **PHP-controlled tool allowlists**, and a built-in **server-side HTML sanitizer** safe for end-user forms.

## Installation

```bash
php artisan lazy:component tiptap
```

Published files:
* `resources/views/lazy-components/tiptap/index.blade.php`
* `resources/js/lazy/components/tiptap.js`
* `resources/css/lazy/components/tiptap.css`

---

## Basic Usage

```blade
<x-lazy::tiptap
    name="content"
    label="Content"
    placeholder="Start writing..."
    show-count
/>
```

---

## Controlling Tools from PHP (Flexibility & Security)

Control which toolbar controls and ProseMirror extensions are enabled directly in PHP via `preset`, `:tools`, or `:exclude`:

```blade
{{-- 1. Built-in presets: minimal | standard (default) | full --}}
<x-lazy::tiptap preset="minimal" name="comment" />
<x-lazy::tiptap preset="full" name="article" />

{{-- 2. Strict PHP allowlist for public end-user comments --}}
<x-lazy::tiptap
    name="comment"
    :tools="['bold', 'italic', 'underline', 'link', 'bulletList']"
/>

{{-- 3. Start from standard/full and remove specific tools --}}
<x-lazy::tiptap
    name="notes"
    preset="standard"
    :exclude="['image', 'fullscreen']"
/>
```

### Available Tools

You can pass any of these keys to `:tools` or `:exclude`:

| Group | Tool Keys | Description |
| :--- | :--- | :--- |
| **History** | `undo`, `redo` | Undo / Redo actions (`Ctrl+Z` / `Ctrl+Y`). |
| **Blocks** | `heading`, `bulletList`, `orderedList`, `taskList`, `blockquote`, `codeBlock` | Paragraph & H1–H4 dropdown, list dropdown, quotes, and code blocks. |
| **Inline Marks** | `bold`, `italic`, `strike`, `code`, `underline`, `highlight`, `link`, `superscript`, `subscript` | Text formatting, multicolor highlight swatches, and floating link pill. |
| **Alignment** | `align` | Left, Center, Right, and Justify alignment for text and images. |
| **Media & Structure** | `image`, `table`, `horizontalRule`, `clearFormat` | Inline image upload/URL block, 6×6 table grid picker + contextual row/col bar, `<hr>`, and clear formatting. |
| **Utilities** | `ai`, `search`, `fullscreen` | Floating bottom AI Assistant dock with inline diff review (shown when `ai-url` is set or `ai` is passed explicitly in `:tools`), Find & Replace popover (with regex/case/whole-word), and edge-to-edge fullscreen toggle. |

> **Presets:** `minimal` (history, basic marks, link, lists), `standard` *(default — all tools except `table`, `horizontalRule`, `clearFormat`)*, `full` *(all 25 tools)*.

---

## Image Upload & URL Block (`+ Add`)

Clicking **+ Add** inserts an inline **Image Block** directly inside the editor. Configure whether users can upload files, paste URLs, or both:

```blade
{{-- URL only (default when upload-url is omitted) --}}
<x-lazy::tiptap name="content" image-mode="url" />

{{-- Both Upload & URL (default automatically when upload-url is provided) --}}
<x-lazy::tiptap
    name="content"
    upload-url="{{ route('editor.upload-image') }}"
    image-mode="both"
    :max-image-size="5"
/>

{{-- Upload only (requires upload-url) --}}
<x-lazy::tiptap
    name="content"
    upload-url="{{ route('editor.upload-image') }}"
    image-mode="upload"
    upload-field="image"
/>
```

### Example Laravel Upload Endpoint

The component sends `POST multipart/form-data` with the `X-CSRF-TOKEN` header (read from `<meta name="csrf-token" content="{{ csrf_token() }}">`) and expects a JSON response containing `url`.

**1. Register the route (`routes/web.php`):**

```php
use App\Http\Controllers\EditorImageController;

Route::post('/editor/upload-image', [EditorImageController::class, 'store'])
    ->middleware('auth')
    ->name('editor.upload-image');
```

**2. Create the controller (`app/Http/Controllers/EditorImageController.php`):**

```php
<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EditorImageController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => ['required', 'file', 'image', 'mimes:jpg,jpeg,png,gif,webp', 'max:5120'],
        ]);

        $path = $validated['image']->store('editor-images', 'public');

        return response()->json([
            'url' => '/storage/'.ltrim($path, '/'),
        ]);
    }
}
```

**3. Link public storage (if not linked yet):**

```bash
php artisan storage:link
```

---

## AI Assistant (`ai-url` & `Tiptap::aiSystemPrompt()`)

Provide `ai-url` to display the **floating bottom AI dock** with an upward quick-actions menu on focus, loading pill with **Stop** (`AbortController`), and **inline ProseMirror diff review** (**Reject** / **Accept**) directly inside the editor canvas without mutating the document until accepted:

```blade
<x-lazy::tiptap
    name="content"
    label="Article"
    ai-url="{{ route('editor.ai') }}"
    :ai-actions="['Proofread', 'Improve writing', 'Make shorter', 'Make longer', 'Summarize']"
/>
```

### Automatic Scope Detection

| Editor State | `scope` | `content` sent | On **Accept** |
| :--- | :--- | :--- | :--- |
| Text highlighted | `"selection"` | Selected HTML fragment | Replaces the highlighted range |
| No highlight, document has content | `"document"` | Full document HTML | Replaces the document in one undoable step |
| No highlight, document is empty | `"insert"` | `null` | Inserts generated HTML into the editor |

### Example Laravel Backend (Laravel AI SDK)

The dock sends `POST` JSON `{ prompt, scope, content, tools }` with `X-CSRF-TOKEN` and expects `{ html: "<p>...</p>" }` (or `{ text: "..." }` fallback). Use `Tiptap::aiSystemPrompt($tools)` so the model strictly outputs clean HTML fragments matching the editor's active tools:

```php
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use LazyUI\Support\Tiptap;
use function Laravel\Ai\agent;

Route::post('/editor/ai', function (Request $request): JsonResponse {
    $validated = $request->validate([
        'prompt' => ['required', 'string', 'max:1000'],
        'scope' => ['required', 'in:selection,document,insert'],
        'content' => ['nullable', 'string', 'max:20000'],
        'tools' => ['nullable', 'array'],
        'tools.*' => ['string'],
    ]);

    $tools = $validated['tools'] ?? Tiptap::PRESETS['standard'];

    $response = agent(
        instructions: Tiptap::aiSystemPrompt($tools),
    )->prompt(json_encode([
        'instruction' => $validated['prompt'],
        'scope' => $validated['scope'],
        'content' => $validated['content'] ?? null,
    ], JSON_UNESCAPED_UNICODE));

    return response()->json([
        'html' => Tiptap::sanitize($response->text, tools: $tools),
    ]);
})->middleware('auth')->name('editor.ai');
```

> **Custom JS / Livewire Fallback:** Passing `'ai'` explicitly in `:tools` without `ai-url` dispatches a bubbling `CustomEvent('lazy-tiptap-ai')` with `{ id, prompt, scope, content, tools, signal, resolve, reject }`.

---

## Server-Side Sanitization (`LazyUI\Support\Tiptap`)

Never trust raw HTML submitted from the browser. Sanitize incoming content on the server using `Tiptap::sanitize()` with the exact same `preset`, `tools`, or `exclude` rules:

```php
use LazyUI\Support\Tiptap;

$cleanHtml = Tiptap::sanitize(
    $request->input('content'),
    preset: 'standard',
);

// Or match a custom end-user allowlist
$cleanComment = Tiptap::sanitize(
    $request->input('comment'),
    tools: ['bold', 'italic', 'underline', 'link', 'bulletList'],
);
```

---

## Props `<x-lazy::tiptap>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string \| null` | auto | Root element ID (used with `LazyTiptap.get(id)`). |
| `name` | `string \| null` | `null` | Form input name for standard submission & validation errors. |
| `label` | `string \| null` | `null` | Field label. |
| `labelTrailing` | `string \| null` | `null` | Right-aligned helper text or slot next to the label. |
| `hint` | `string \| null` | `null` | Helper text displayed below the editor. |
| `error` | `string \| null` | `null` | Validation error message (auto-reads `$errors->first($name)`). |
| `value` | `string \| null` | `null` | Initial HTML content (or pass HTML inside the component slot). |
| `placeholder` | `string` | `'Start writing...'` | Empty editor placeholder text. |
| `preset` | `string` | `'standard'` | Toolbar preset: `minimal`, `standard`, or `full`. |
| `tools` | `array \| null` | `null` | Explicit PHP allowlist of tool keys (overrides `preset`). |
| `exclude` | `array` | `[]` | Tool keys to remove from the selected preset. |
| `codeLanguages` | `array \| null` | `null` | Plain list of language slugs (`['php', 'go', 'rust']`) for the Code Block suggestion pill (defaults to 15 common languages; any custom slug can also be typed). |
| `toolbar` | `bool` | `true` | Show or hide the toolbar. |
| `uploadUrl` | `string \| null` | `null` | Backend `POST` endpoint URL for image uploads. |
| `imageMode` | `string \| null` | auto | `'both'`, `'upload'`, or `'url'` (defaults to `'both'` if `uploadUrl` is set, else `'url'`). |
| `maxImageSize` | `int` | `5` | Max image upload file size in MB. |
| `uploadField` | `string` | `'image'` | Multipart form field name sent to `uploadUrl`. |
| `aiUrl` | `string \| null` | `null` | Backend `POST` JSON endpoint for the floating bottom AI dock (`{ prompt, scope, content, tools }` -> `{ html }` or `{ text }`). |
| `aiActions` | `array \| null` | `null` | Quick-action items shown above the AI bar on focus (defaults to `['Proofread', 'Improve writing', 'Make shorter', 'Make longer', 'Summarize']`). |
| `container` | `string \| null` | `null` | Content max-width container: `'prose'` (`48rem`), `'sm'`, `'md'`, `'lg'`, `'xl'`, `'2xl'`, `'wide'`, `'full'`, or any CSS length (e.g. `'720px'`). |
| `minHeight` | `string` | `'220px'` | Minimum editable area height. |
| `maxHeight` | `string \| null` | `null` | Optional maximum height with internal scrolling. |
| `maxlength` | `int \| null` | `null` | Hard character limit enforced by Tiptap `CharacterCount`. |
| `showCount` | `bool` | `false` | Shows live word and character counts below the editor. |
| `invalid` | `bool` | `false` | Forces error border state. |
| `disabled` | `bool` | `false` | Disables interaction. |
| `readonly` | `bool` | `false` | Renders content as read-only without toolbar. |
| `required` | `bool` | `false` | Marks the field required. |

---

## JavaScript API (`window.LazyTiptap`)

Resolve the wrapper instance with `LazyTiptap.get(id)`. Access the native Tiptap v3 Editor via `tiptap.editor`:

```js
const tiptap = LazyTiptap.get('article-editor');

if (tiptap) {
    tiptap.on('change', ({ html }) => console.log('HTML updated:', html));

    const html = tiptap.getHTML();
    const text = tiptap.getText();
    tiptap.setContent('<p>Updated from JS!</p>');
    tiptap.focus('end');

    // Access native Tiptap v3 Editor
    console.log(tiptap.editor?.isActive('bold'));
}
```
