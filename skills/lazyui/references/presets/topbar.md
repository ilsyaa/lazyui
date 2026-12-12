---
title: Topbar Preset
description: Horizontal navigation bar with nested dropdown submenus, Priority+ More overflow, and mobile collapse menu.
preset: topbar
---

# Preset: `topbar`

Horizontal top navigation bar suited for SaaS apps and dashboards that prefer full horizontal canvas space without a persistent sidebar.

## Installation

```bash
php artisan lazy:preset app --preset=topbar
```

## Published Files

- `resources/views/{path}/index.blade.php` (starter page)
- `resources/views/{path}/layouts/app.blade.php`
- `resources/views/{path}/layouts/navbar.blade.php`
- `resources/views/{path}/layouts/settings-sheet.blade.php`
- `resources/js/lazy/presets/topbar.js`
- `routes/{path}.php` (optional, linked from `routes/web.php`)

## Layout Contract

- **Blade Sections:** `@section('title', '...')` and `@section('content')`.
- **Page Width:** Controlled per page via `<x-lazy::layout.container size="wide|xl|lg|md|sm">` inside `@section('content')`.
- **Navbar:** Contains mobile menu button (`#lazy-topbar-toggle`), brand link, horizontal `<x-lazy::layout.nav orientation="horizontal" data-lazy-topbar-nav>`, fullscreen toggle (`[data-lazy-fullscreen-toggle]`, handled globally by `core/fullscreen.js`), Notifications popover, Theme quick-toggle, Appearance sheet trigger, and Profile dropdown.

## Interactive Features (`presets/topbar.js`)

- **Nested Submenus:** Uses `<x-lazy::dropdown>` and `<x-lazy::dropdown.submenu>` for multi-level topbar menus.
- **Priority+ (`More ▾`) Overflow:** Observes `[data-lazy-topbar-nav]` with `ResizeObserver` and moves overflowing links or dropdown groups into `[data-topbar-more]` automatically without clipping text.
- **Mobile Collapse Menu:** `#lazy-topbar-toggle` toggles `#lazy-topbar-menu` on small screens and closes automatically on `wire:navigate`.
