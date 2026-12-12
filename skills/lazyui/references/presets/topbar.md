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
- **Navbar:** Contains mobile dropdown toggle (`#lazy-topbar-toggle` opening full-height `#lazy-topbar-panel`), brand link, horizontal `<x-lazy::layout.nav orientation="horizontal" data-lazy-topbar-nav>`, fullscreen toggle (`[data-lazy-fullscreen-toggle]` on `sm+`, handled globally by `core/fullscreen.js`), Notifications popover, and Profile dropdown.

## Interactive Features (`presets/topbar.js`)

- **Nested Submenus:** Uses `<x-lazy::dropdown>` and `<x-lazy::dropdown.submenu>` for multi-level topbar menus.
- **Priority+ (`More ▾`) Overflow:** Observes `[data-lazy-topbar-nav]` with `ResizeObserver` and moves overflowing links or dropdown groups (including nested submenus and `wire:navigate`) into `[data-topbar-more]` automatically without clipping text.
- **Full-Height Mobile Dropdown (Single Source of Truth):** Edit navigation items once inside `[data-lazy-topbar-nav]` in `navbar.blade.php`. On load and `livewire:navigated`, `presets/topbar.js` builds `#lazy-topbar-menu` inside `#lazy-topbar-panel` (`fixed` below the header, height `calc(100dvh - headerBottom)` with `LazyUI.scrollLock` so underlying content cannot bleed or scroll behind). Opening animates cleanly from top with `LazyMotion.stagger` row reveal, swaps the hamburger/close icon, includes collapsible `<details>` submenus, pinned footer utilities (`Appearance`, theme toggle, GitHub), and auto-closes on `Esc`, link click, or resize to `>= 1024px`.
