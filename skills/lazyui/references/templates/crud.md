---
title: CRUD Template (Multi-Page)
description: Multi-page Yajra DataTables SSR CRUD scaffold with separate index, create, show, and edit views using wire:navigate.
template: crud
---

# Template: `crud` (Multi-Page)

Full-page CRUD resource module backed by `<x-lazy::datatable>` SSR, `<x-lazy::form ajax toast="each">`, and `wire:navigate` transitions. Compatible with all LazyUI layout presets (`sidebar-inset`, `topbar`, `dual-sidebar`).

## Generation

```bash
php artisan lazy:template crud \
    --resource=invoices \
    --model=Invoice \
    --panel=admin \
    --force \
    --no-interaction
```

## Required Components

Automatically checked/published via `template.json`:
`alert`, `badge`, `breadcrumb`, `button`, `card`, `datatable`, `dropdown`, `form`, `input`, `layout`, `toast` (+ any introspected field components such as `textarea`, `switch`, `number-input`, `date-picker`).

## Generated Files

- **Controller:** `app/Http/Controllers/{Panel?}/{Model}Controller.php`
  - `index(Request $request): View|JsonResponse` — returns view on HTML requests, `DataTables::eloquent(...)->toJson()` when `$request->expectsJson()`.
  - `create(): View`, `show($model): View`, `edit($model): View`.
  - `store(Request $request): JsonResponse|RedirectResponse` & `update(Request $request, $model): JsonResponse|RedirectResponse` — supports `intent=exit` (redirect to index) and `intent=stay` (stay on edit), flashes `lazy-toast-success` on redirect, and returns JSON `{ message, redirect, data }` for AJAX forms.
  - `destroy(Request $request): JsonResponse|RedirectResponse` — unified single & bulk deletion expecting `ids[]`.
  - Inline `rules(): array` validation generated from database schema introspection.
- **Views:** `resources/views/{panel?}/{resource}/`
  - `index.blade.php` — `<x-lazy::layout.container size="wide">` + `<x-lazy::datatable>` with `:row.id` links and `data-dt-delete` single/bulk deletion.
  - `create.blade.php`, `edit.blade.php`, `show.blade.php` — `<x-lazy::layout.container size="lg">` + `<x-lazy::breadcrumb>` inside `@section('content')` + `<x-lazy::card>` with `<x-lazy::form.section aside>` and `<x-lazy::form.actions divided>` (`Save & stay` + primary submit).
  - `_form.blade.php` — shared form fields partial.
- **Routes:** Appends `Route::delete('{resource}', ...)` and `Route::resource('{resource}', ...)->only(['index', 'create', 'store', 'show', 'edit', 'update'])` to `routes/{panel}.php` (or `routes/web.php`).
