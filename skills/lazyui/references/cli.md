---
title: CLI Commands
description: Artisan commands provided by LazyUI for installation, publishing components, generating layout presets, and publishing the AI agent skill.
---

# CLI Commands

LazyUI provides five Artisan commands under the `lazy` namespace.

## `php artisan lazy:install`

Installs LazyUI core CSS, JS (`core/` including `LazyUI`, `LazyBaseComponent`, `animate`, and `LazyMotion`), `public/lazy/theme.js`, and wires `@vite(['resources/css/lazy/app.css', 'resources/js/lazy/app.js'])`.

```bash
php artisan lazy:install
```

---

## `php artisan lazy:component`

Publishes a LazyUI Blade component (plus any companion JS/CSS files) into `resources/views/lazy-components/` and installs required NPM dependencies when needed.

```bash
# Publish a specific component
php artisan lazy:component button
php artisan lazy:component datatable
php artisan lazy:component layout

# Publish all available components
php artisan lazy:component all
```

### Arguments & Options

| Argument / Option | Description |
| :--- | :--- |
| `name` | Component name (e.g. `button`, `form`, `datatable`, `layout`, or `all`). |
| `--silent` | Suppress interactive output. |
| `--no-npm` | Skip installing external NPM dependencies (e.g. `apexcharts`, `datatables.net`, `@tiptap/core`). |

---

## `php artisan lazy:preset`

Generates an application layout preset (`app.blade.php`, header/sidebar/navbar partials, settings sheet, starter `index.blade.php`, preset JS in `resources/js/lazy/presets/`, and a route file in `routes/{path}.php` linked from `routes/web.php`).

```bash
# Interactive preset selection
php artisan lazy:preset admin

# Specify preset directly
php artisan lazy:preset admin --preset=sidebar-inset
php artisan lazy:preset app --preset=topbar
php artisan lazy:preset workspace --preset=dual-sidebar
```

### Arguments & Options

| Argument / Option | Description |
| :--- | :--- |
| `path` | Target module slug/path (e.g. `admin`, `app`, `workspace`). Cannot be `components`, `lazy`, or `lazy-components`. |
| `--preset=` | Preset template: `sidebar-inset`, `topbar`, or `dual-sidebar`. |

### Generated Files

- `resources/views/{path}/index.blade.php`
- `resources/views/{path}/layouts/*.blade.php`
- `resources/js/lazy/presets/{preset}.js` (when present)
- `routes/{path}.php` (optionally linked in `routes/web.php`)

See individual preset guides: [sidebar-inset](presets/sidebar-inset.md), [topbar](presets/topbar.md), [dual-sidebar](presets/dual-sidebar.md).

---

## `php artisan lazy:template`

Generates complete, ready-to-use CRUD modules (pure-JSON Yajra DataTables Controller with inline validation, zero-JS LazyUI Blade views, and routes) backed by `<x-lazy::datatable>`.

For AI agents: **always pass explicit flags + `--no-interaction`** so the command runs cleanly without blocking on interactive prompts.

```bash
# Interactive step-by-step wizard (for human developers)
php artisan lazy:template

# Non-interactive CRUD (multi-page: index, create, show, edit, _form views with wire:navigate)
php artisan lazy:template crud \
    --resource=invoices \
    --model=Invoice \
    --panel=admin \
    --force \
    --no-interaction

# Non-interactive Single-Page CRUD (single index view with slide-over Sheets + fetch JSON)
php artisan lazy:template crud-single \
    --resource=products \
    --model=Product \
    --panel=admin \
    --force \
    --no-interaction

# Non-interactive Auth Split-Screen (pure Blade views + Route::view(), no controller)
php artisan lazy:template auth-split \
    --resource=auth \
    --force \
    --no-interaction
```

### Arguments & Options

| Argument / Option | Description |
| :--- | :--- |
| `template` | Template folder name inside `packages/lazyui/templates/` (`crud`, `crud-single`, `auth-split`, `auth-full`, `errors`, or `emails`). |
| `--resource=` | Plural resource slug / URL segment (e.g. `products`, `users`, `invoices`). |
| `--model=` | Eloquent model name or FQN (e.g. `Product` or `App\Models\Product`). Defaults to singular StudlyCase of `--resource`. |
| `--panel=` | Optional preset panel slug (e.g. `admin`). Auto-targets `App\Http\Controllers\Admin`, `resources/views/admin/{resource}`, layout `admin.layouts.app`, and `routes/admin.php`. |
| `--layout=` | Explicit Blade layout view to extend (overrides auto-detected `{panel}.layouts.app` or `layouts.app`). |
| `--force` | Overwrite existing generated files without prompting. |
| `--skip-components` | Skip checking/publishing missing LazyUI components required by the template. |

### Automatic Model & Database Introspection

When `App\Models\{Model}` exists and its database table exists (`Schema::hasTable`), `lazy:template crud` inspects the table columns automatically (ignoring `id`, timestamps, soft-deletes, passwords, tokens, and `*_id` foreign keys) and maps each column to matching LazyUI Blade components and Laravel validation rules:

- `boolean` / `tinyint(1)` / `is_*` / `has_*` → `<x-lazy::switch>` (`['boolean']`)
- `text` / `mediumtext` / `longtext` → `<x-lazy::textarea>` (`['required|nullable', 'string']`)
- `int` / `bigint` / `decimal` / `float` → `<x-lazy::number-input>` (`integer` or `numeric`)
- `date` → `<x-lazy::date-picker>` (`date`)
- `*email*` → `<x-lazy::input type="email">` (`email`)
- default → `<x-lazy::input>` (`string`, `max:255`)

When the model or table does not exist yet, it falls back cleanly to starter fields (`name`, `description`, `is_active`).

### Available Templates

- [`crud`](templates/crud.md) — Multi-page CRUD (`index`, `create`, `show`, `edit`, `_form`) with `wire:navigate`.
- [`crud-single`](templates/crud-single.md) — Single-page CRUD with slide-over Sheets and JSON `show`/`edit` endpoints.
- [`auth-split`](templates/auth-split.md) — Split-screen authentication Blade views (`login`, `register`, `forgot-password`, `reset-password`) with `Route::view()` routes.
- [`auth-full`](templates/auth-full.md) — Centered full-screen authentication Blade views (`login`, `register`, `forgot-password`, `reset-password`, `verify-email`, `confirm-password`, `two-factor-challenge`) with `Route::view()` routes.
- [`errors`](templates/errors.md) — Complete HTTP error pages (`401`, `402`, `403`, `404`, `419`, `429`, `500`, `503`) published into `resources/views/errors/`.
- [`emails`](templates/emails.md) — 19 plug-and-play monochrome Blade email templates + shared layout (`auth/`, `team/`, `billing/`, `broadcast/`) published into `resources/views/emails/`.

---

## `php artisan lazy:skill`

Publishes the LazyUI Agent Skill (`SKILL.md` + `references/`) into your AI coding agent's skills directory.

```bash
# Interactive target selection (.agents, .claude, .cursor, or custom)
php artisan lazy:skill

# Publish directly to a target directory without prompting
php artisan lazy:skill --target=.agents/skills/lazyui --force
```

### Options

| Option | Description |
| :--- | :--- |
| `--target=` | Target agent skills folder (`.agents`, `.claude`, `.cursor`, or a custom path). |
| `--force` | Overwrite existing skill files without prompting. |
