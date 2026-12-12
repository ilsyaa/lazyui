---
title: Sidebar Inset Preset
description: Collapsible left sidebar with minimal icon rail, flyout submenus, inset content panel, and mobile drawer.
preset: sidebar-inset
---

# Preset: `sidebar-inset`

Collapsible left sidebar paired with an inset main canvas panel and mobile slide-over drawer.

## Installation

```bash
php artisan lazy:preset admin --preset=sidebar-inset
```

## Published Files

- `resources/views/{path}/index.blade.php` (starter page)
- `resources/views/{path}/layouts/app.blade.php`
- `resources/views/{path}/layouts/header.blade.php`
- `resources/views/{path}/layouts/sidebar.blade.php`
- `resources/views/{path}/layouts/settings-sheet.blade.php`
- `resources/js/lazy/presets/sidebar-inset.js`
- `routes/{path}.php` (optional, linked from `routes/web.php`)

## Layout Contract

- **Blade Sections:** `@section('title', '...')` and `@section('content')`.
- **Page Width:** Controlled per page via `<x-lazy::layout.container size="wide|xl|lg|md|sm">` inside `@section('content')` (not hardcoded in `app.blade.php`).
- **Header:** Contains mobile sidebar drawer trigger (`#lazy-sidebar-open`), fullscreen toggle (`[data-lazy-fullscreen-toggle]`, handled globally by `core/fullscreen.js`), Notifications popover, Theme quick-toggle, Appearance sheet trigger, and Profile dropdown.

## Interactive Features (`presets/sidebar-inset.js`)

- **Desktop Minimal Rail (`html[sidebar-mode="minimal"]`):** Press `Ctrl+B` or click `[data-lazy-sidebar-toggle]` to animate between full sidebar and `60px` icon rail, persisted in `localStorage` (`lazy_sidebar_mode`).
- **Minimal Flyout Submenus:** Clicking a collapsible `<x-lazy::layout.nav.group>` in minimal mode opens a floating flyout (`#lazy-sidebar-flyout`) next to the icon without expanding the sidebar.
- **Zero-Flicker Init:** Inline 1-line `<head>` script in `app.blade.php` sets `sidebar-mode="minimal"` before first paint.
- **`wire:navigate` Safe:** Sidebar is wrapped in `@persist` and preserves scroll position across Livewire page transitions.
