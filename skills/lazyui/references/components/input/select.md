---
title: Select
description: Unified select component supporting basic, native, searchable, multi-select chips, rich icon/image + description options, thousands-of-items datasets, and async remote search.
category: Input
component: <x-lazy::select>
---

# Select

The **Select** component combines **Basic Select**, **Searchable Select**, **Multi-Select**, and **Native Select** into a single `<x-lazy::select>` tag. Its height, border radius, and surface styles (`shadow`, `border`, `flat`) are designed to match `<x-lazy::input>` and `<x-lazy::button>`.

## Installation

```bash
php artisan lazy:component select
```

Published files:
* `resources/views/lazy-components/select/index.blade.php`
* `resources/views/lazy-components/select/option.blade.php`
* `resources/js/lazy/components/select.js`
* `resources/css/lazy/components/select.css`

---

## Basic Usage

```blade
<x-lazy::select
    name="region"
    label="Deployment region"
    placeholder="Choose a region..."
    :options="[
        'sin1' => 'Singapore (sin1)',
        'hnd1' => 'Tokyo (hnd1)',
        'fra1' => 'Frankfurt (fra1)',
        'iad1' => 'Washington, D.C. (iad1)',
    ]"
    value="sin1"
    clearable
/>
```

---

## Variations

### Rich Options (Icon SVG, Image & Description)

Supports `image` (image URL / `.svg`), `icon` (inline `<svg>`), and `description` via either the `:options` array or `<x-lazy::select.option>`:

```blade
<x-lazy::select name="role" label="Member role" placeholder="Select role...">
    <x-lazy::select.option value="admin" label="Admin" description="Full access to billing and settings" selected>
        <x-slot:icon>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
            </svg>
        </x-slot:icon>
    </x-lazy::select.option>

    <x-lazy::select.option value="developer" label="Developer" description="Deploy preview & read runtime logs" image="/icons/code.svg" />
</x-lazy::select>
```

### Multi-Select + SSR Existing Value

```blade
<x-lazy::select
    name="stack"
    label="Tech stack"
    searchable
    multiple
    clearable
    :options="$frameworks"
    :value="old('stack', ['laravel', 'livewire'])"
/>
```

> During SSR, Blade immediately renders the selected chips and `<input type="hidden" name="stack[]" value="...">` without flickering. For `multiple` + `src` (remote search), `:value` also accepts labeled objects: `[['value' => 1, 'label' => 'Nadia']]`.

### Large Datasets (Hundreds–Thousands) & Async Remote Search (`src`)

* **Large client-side (`:options` + `max-render`):** Data is stored lightweight as JSON and only rendered when the dropdown opens (capped by `max-render="100"`), then filtered instantly in JS memory as you type.
* **Server-side (`src`):** Queries a JSON endpoint (`GET /api/users?q=...`) with a `250ms` debounce and loading spinner:

```blade
<x-lazy::select
    name="user_id"
    label="Assign owner"
    src="/api/users/search"
    placeholder="Search users..."
    :value="['value' => 42, 'label' => 'Nadia Putri']"
/>
```

---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string\|null` | `null` | Field name (automatically becomes `name[]` when `multiple`); automatically checks `$errors` & `old()`. |
| `id` | `string\|null` | `auto` | Unique component ID. |
| `label` | `string\|null` | `null` | Label above the select (optional). |
| `labelTrailing` | `string\|null` | `null` | Text/slot on the right side of the label row. |
| `hint` | `string\|null` | `null` | Helper text below the select. |
| `error` | `string\|null` | `null` | Explicit error message or automatically resolved from `$errors`. |
| `placeholder` | `string` | `'Select an option...'` | Text shown when no value is selected. |
| `options` | `array` | `[]` | Associative array `['k' => 'Label']` or list `[['value', 'label', 'description', 'icon', 'image', 'disabled']]`. |
| `value` | `string\|array\|null` | `null` | Initial selected value (supports scalar IDs as well as labeled arrays for `src`). |
| `size` | `string` | `'md'` | `xs`, `sm`, `md`, `lg`. |
| `variant` | `string` | `'outline'` | `outline` or `filled`. |
| `native` | `bool` | `false` | Use the browser's native `<select>` element. |
| `searchable` | `bool` | `false` | Enable the search input inside the dropdown. |
| `searchPlaceholder` | `string` | `'Search...'` | Placeholder for the search box. |
| `multiple` | `bool` | `false` | Enable multiple selection with chip tags. |
| `maxTags` | `int` | `3` | Maximum visible chips before collapsing into `+N more`. |
| `clearable` | `bool` | `false` | Show a clear (`×`) button for the selection. |
| `src` | `string\|null` | `null` | JSON endpoint URL for async/remote search (`?q=...`). |
| `loadingText` | `string` | `'Loading options...'` | Text displayed inside the dropdown body while remote options are loading. |
| `emptyText` | `string` | `'No results found'` | Text displayed when no matching options are found. |
| `maxRender` | `int` | `100` | Maximum number of option DOM nodes rendered at once for large datasets. |
| `invalid` | `bool` | `false` | Force error state appearance. |
| `disabled` | `bool` | `false` | Disable the select. |
| `required` | `bool` | `false` | Mark the field as required (`*`). |

---

## JavaScript API & Events (`window.LazySelect`)

Always resolve the instance with `LazySelect.get(id)` (plus `LazySelect.closeAll()`):

```js
const select = LazySelect.get('my-select');

if (select) {
    select.on('change', ({ value, items }) => console.log('Selected:', value, items));
    select.on('search', ({ query }) => console.log('Search:', query));

    select.setOptions([{ value: 'id', label: 'Indonesia' }]);
    select.setValue('id');
    console.log(select.getValue());
    select.open();
}

LazySelect.closeAll();
```

* `lazy-select-change` (`select.on('change', fn)`) — Dispatched when the selection changes (`{ value, items }`).
* `lazy-select-search` (`select.on('search', fn)`) — Dispatched when the search query changes (`{ query }`).

---

## Backend SSR & Livewire

### 1. Laravel Edit Form (`:options` + `:value` + `old()`)

When an edit form is rendered on the server, the component automatically reads `old($name)` and `$errors->first($name)`, and renders the selected chips along with `<input type="hidden" name="tags[]">` right from SSR:

```php
// Controller
public function edit(Post $post)
{
    $tags = Tag::query()
        ->orderBy('name')
        ->get(['id as value', 'name as label'])
        ->toArray();

    return view('posts.edit', [
        'post' => $post,
        'tags' => $tags,
        'selectedTags' => $post->tags()->pluck('tags.id')->map(fn ($id) => (string) $id)->all(),
    ]);
}
```

```blade
<form method="POST" action="{{ route('posts.update', $post) }}">
    @csrf
    @method('PUT')

    <x-lazy::select
        name="category_id"
        label="Category"
        :options="$categories"
        :value="$post->category_id"
        required
    />

    <x-lazy::select
        name="tags"
        label="Tags"
        searchable
        multiple
        clearable
        :options="$tags"
        :value="$selectedTags"
    />

    <x-lazy::button type="submit">Save</x-lazy::button>
</form>
```

```php
// Validate & save in Controller
$validated = $request->validate([
    'category_id' => ['required', 'exists:categories,id'],
    'tags' => ['nullable', 'array'],
    'tags.*' => ['exists:tags,id'],
]);

$post->update(['category_id' => $validated['category_id']]);
$post->tags()->sync($validated['tags'] ?? []);
```

### 2. Remote Search Endpoint (`src`) + SSR Existing Value

The `GET ?q=...` endpoint returns a JSON array `[...]` or `{ "data": [...] }` with `value` (or `id`), `label` (or `name`), and optional `description`, `image`, `icon`, `disabled` keys:

```php
public function search(Request $request)
{
    $q = $request->string('q')->trim();

    $users = User::query()
        ->when($q->isNotEmpty(), fn ($query) => $query->where('name', 'like', "%{$q}%"))
        ->limit(30)
        ->get()
        ->map(fn (User $user) => [
            'value' => (string) $user->id,
            'label' => $user->name,
            'description' => $user->email,
            'image' => $user->avatar_url,
        ]);

    return response()->json($users);
}
```

For edit forms using `src` (where `:options` is initially empty), pass a labeled `:value` so the label/chips render immediately during SSR:

```blade
{{-- Single --}}
<x-lazy::select
    name="owner_id"
    label="Project owner"
    src="{{ route('api.users.search') }}"
    :value="$project->owner ? ['value' => $project->owner->id, 'label' => $project->owner->name] : null"
/>

{{-- Multiple --}}
<x-lazy::select
    name="members"
    label="Members"
    multiple
    src="{{ route('api.users.search') }}"
    :value="$project->members->map(fn ($u) => ['value' => $u->id, 'label' => $u->name])->all()"
/>
```

### 3. Livewire
* For **single select**, `wire:model="categoryId"` is forwarded to `<input type="hidden">` and automatically dispatches `input` & `change` events when an option is selected.
* For **multi-select**, listen to the `lazy-select-change` event (`$event.detail.value`) to sync with a Livewire array property:

```blade
<x-lazy::select
    label="Tags"
    multiple
    :options="$tags"
    :value="$selectedTags"
    x-on:lazy-select-change="$wire.set('selectedTags', $event.detail.value)"
/>
```
