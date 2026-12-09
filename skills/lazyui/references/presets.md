---
title: Layout Presets & Theme
description: Starter application shell presets (sidebar-inset, topbar, dual-sidebar) and the LazySettings theme/surface/palette/font system.
---

# Layout Presets & Theme

LazyUI ships three responsive application shell presets in `packages/lazyui/resources/views/presets/`. All presets share `<x-lazy::layout.container :size="$containerSize ?? 'wide'">` (`1600px` max width), a unified header with Notifications popover & Profile dropdown, and the Appearance `settings-sheet`.

## Available Presets

### 1. `sidebar-inset`

Collapsible left sidebar with inset content panel and mobile slide-over drawer.

```bash
php artisan lazy:preset admin --preset=sidebar-inset
```

- **Desktop Minimal Rail (`html[sidebar-mode="minimal"]`):** Press `Ctrl+B` or click the sidebar toggle to collapse to a `60px` icon rail.
- **Minimal Flyout Dropdown:** Clicking a collapsible `<x-lazy::layout.nav.group>` in minimal mode opens a floating flyout (`#lazy-sidebar-flyout`) next to the icon without expanding the whole sidebar.
- **Zero-Flicker Init:** Inline `<head>` script sets `sidebar-mode="minimal"` on `<html>` before first paint.

### 2. `topbar`

Horizontal navigation bar with nested dropdown submenus and automatic Priority+ overflow.

```bash
php artisan lazy:preset app --preset=topbar
```

- **Nested Submenus:** Uses `<x-lazy::dropdown>` and `<x-lazy::dropdown.submenu>` for multi-level menus.
- **Priority+ (`More ▾`) Overflow:** `[data-lazy-topbar-nav]` automatically measures item widths via `ResizeObserver` and moves overflowing items into the `More` dropdown without clipping text.

### 3. `dual-sidebar`

Full-height primary Icon Rail paired with a contextual secondary sidebar and full-width top header.

```bash
php artisan lazy:preset workspace --preset=dual-sidebar
```

- **Module Switcher:** Clicking icons in `rail.blade.php` (`[data-dual-module]`) switches the active module pill and secondary sidebar section (`[data-dual-section]`), persisted in `localStorage` (`lazy_dual_module`).
- **Collapsible Secondary Panel:** Click `[data-dual-panel-toggle]` at the bottom of the rail or press `Ctrl+B` to animate the secondary panel width (`232px` ↔ `0px`).
- **Zero-Flicker Init:** Inline `<head>` script sets `dual-module` and `dual-panel` attributes on `<html>` before first paint.

---

## Theme & Appearance API (`window.LazySettings`)

Loaded via `public/lazy/theme.js` (persisted in `localStorage` under `lazy_settings`).

```js
// Theme mode: 'light' | 'dark' | 'auto' | 'toggle'
LazySettings.setTheme('dark');

// Surface style: 'shadow' | 'border' | 'flat'
LazySettings.setStyle('border');

// Semantic color palette: 'default' | 'soft'
LazySettings.setPalette('soft');

// Font family: 'inter' | 'sans' | 'mono' | 'serif'
LazySettings.setFont('inter');

// Reset all appearance settings to defaults
LazySettings.resetAppearance();
```

### HTML Attributes & CSS Tokens

| Attribute on `<html>` | Values | Affected CSS Tokens |
| :--- | :--- | :--- |
| `theme-mode` | `light`, `dark` | `color-scheme`, all `light-dark(...)` tokens |
| `theme-style` | `shadow`, `border`, `flat` | `--surface-border`, `--surface-shadow`, `--control-*`, `--sidebar-shadow`, `--header-shadow` |
| `theme-palette` | `default`, `soft` | `--status-success`, `--status-warning`, `--status-danger`, `--status-info`, `--chart-1`..`--chart-5` |
| `theme-font` | `inter`, `sans`, `mono`, `serif` | `--font-body` (`--font-sans`) |

- **Keyboard Shortcut:** `Ctrl+D` toggles light/dark theme globally.
- **Data Attributes for UI Controls:** `[data-theme-mode]`, `[data-theme-style]`, `[data-theme-palette]`, `[data-theme-font]` automatically receive `data-active` and `aria-pressed="true"` when active.
