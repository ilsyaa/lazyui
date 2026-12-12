---
title: Dual Sidebar Preset
description: Full-height primary icon rail module switcher paired with a contextual secondary sidebar and inset canvas panel.
preset: dual-sidebar
---

# Preset: `dual-sidebar`

Two-tier navigation shell combining a fixed icon rail (module switcher) with a collapsible contextual secondary sidebar.

## Installation

```bash
php artisan lazy:preset workspace --preset=dual-sidebar
```

## Published Files

- `resources/views/{path}/index.blade.php` (starter page)
- `resources/views/{path}/layouts/app.blade.php`
- `resources/views/{path}/layouts/rail.blade.php`
- `resources/views/{path}/layouts/sidebar.blade.php`
- `resources/views/{path}/layouts/header.blade.php`
- `resources/views/{path}/layouts/settings-sheet.blade.php`
- `resources/js/lazy/presets/dual-sidebar.js`
- `routes/{path}.php` (optional, linked from `routes/web.php`)

## Layout Contract

- **Blade Sections:** `@section('title', '...')` and `@section('content')`.
- **Page Width:** Controlled per page via `<x-lazy::layout.container size="wide|xl|lg|md|sm">` inside `@section('content')`.
- **Header:** Displays the active desktop module pill aligned over the secondary sidebar, mobile drawer trigger (`#lazy-dual-open`), fullscreen toggle (`[data-lazy-fullscreen-toggle]`, handled globally by `core/fullscreen.js`), Notifications popover, Theme quick-toggle, Appearance sheet trigger, and Profile dropdown.

## Interactive Features (`presets/dual-sidebar.js`)

- **Module Switcher:** Clicking icons in `rail.blade.php` (`[data-dual-module]`) updates `html[dual-module="..."]`, toggles the matching `[data-dual-section]` in `sidebar.blade.php` and `[data-dual-title]` in `header.blade.php`, and persists in `localStorage` (`lazy_dual_module`).
- **Collapsible Secondary Panel:** Click `[data-dual-panel-toggle]` or press `Ctrl+B` to animate the secondary sidebar between `232px` and `0px` (`html[dual-panel="collapsed"]`, persisted in `lazy_dual_panel`).
- **Zero-Flicker Init:** Inline 1-line `<head>` script in `app.blade.php` sets `dual-module` and `dual-panel` before first paint.
