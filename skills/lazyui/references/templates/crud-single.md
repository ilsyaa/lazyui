---
title: CRUD Single-Page Template (Sheet)
description: Single-page DataTable SSR CRUD scaffold with slide-over Sheets for create, edit, and view backed by JSON controller endpoints.
template: crud-single
---

# Template: `crud-single` (Single-Page Sheet)

Single-page CRUD resource module combining `<x-lazy::datatable>` SSR with right-side `<x-lazy::sheet>` overlays for Create, Edit, and View Detail—compatible with all LazyUI layout presets (`sidebar-inset`, `topbar`, `dual-sidebar`).

## Generation

```bash
php artisan lazy:template crud-single \
    --resource=products \
    --model=Product \
    --panel=admin \
    --force \
    --no-interaction
```

## Required Components

Automatically checked/published via `template.json`:
`alert`, `badge`, `button`, `datatable`, `dropdown`, `form`, `input`, `layout`, `sheet`, `toast` (+ any introspected field components such as `textarea`, `switch`, `number-input`, `date-picker`).

## Generated Files

- **Controller:** `app/Http/Controllers/{Panel?}/{Model}Controller.php`
  - `index(Request $request): View|JsonResponse` — returns `index` view on HTML requests, `DataTables::eloquent(...)->toJson()` when `$request->expectsJson()`.
  - `store(Request $request): JsonResponse` — validates via inline `rules()`, creates record, returns `201` JSON `{ message, data }` (no `redirect`).
  - `show($model): JsonResponse` & `edit($model): JsonResponse` — returns `200` JSON `{ data }` (easy to extend with eager-loaded relations or full fields omitted from the table query).
  - `update(Request $request, $model): JsonResponse` — validates and updates record, returns `200` JSON `{ message, data }`.
  - `destroy(Request $request): JsonResponse` — unified single & bulk deletion expecting `ids[]`.
- **View:** `resources/views/{panel?}/{resource}/index.blade.php`
  - `<x-lazy::layout.container size="wide">` + `<x-lazy::datatable>` with `:row.id` triggers (`data-crud-show`, `data-crud-edit`, `data-crud-update`) and declarative `data-dt-delete`.
  - Create/Edit `<x-lazy::sheet>` containing `<x-lazy::form ajax toast="each" novalidate disable-on-submit>` and pinned footer submit button (`form="{{ $formId }}"`).
  - View Detail `<x-lazy::sheet>` containing `<dl>` rows with `[data-crud-field]`.
  - Scoped page script using instance-first APIs (`LazyForm.get()`, `LazySheet.get()`, `LazyDataTable.get()`):
    - **Create:** `LazyForm.get(formId).setAction(storeUrl).setMethod('POST').clear()` → opens form sheet.
    - **Edit:** `fetch(editUrl)` → `LazyForm.get(formId).setAction(updateUrl).setMethod('PUT').fill(record)` → opens form sheet.
    - **Show:** `fetch(showUrl)` → populates `[data-crud-field]` → opens view sheet.
    - **After submit:** `LazyForm.get(formId).on('after-submit', ({ status }) => ...)` closes the sheet and calls `LazyDataTable.get(tableId).reload(false)` on success.
- **Routes:** Appends `Route::delete('{resource}', ...)` and `Route::resource('{resource}', ...)->only(['index', 'store', 'show', 'edit', 'update'])` to `routes/{panel}.php` (or `routes/web.php`).
