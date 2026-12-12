---
title: Theme & Appearance (LazySettings)
description: Runtime theme mode, surface style, semantic color palette, and font controls powered by public/lazy/theme.js.
---

# Theme & Appearance (`window.LazySettings`)

Loaded via `public/lazy/theme.js` (persisted in `localStorage` under `lazy_settings`) and applied to `<html>` before first paint to avoid theme flicker.

## JavaScript API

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

## HTML Attributes & CSS Tokens

| Attribute on `<html>` | Values | Affected CSS Tokens |
| :--- | :--- | :--- |
| `theme-mode` | `light`, `dark` | `color-scheme`, all `light-dark(...)` tokens |
| `theme-style` | `shadow`, `border`, `flat` | `--surface-border`, `--surface-shadow`, `--control-*`, `--sidebar-shadow`, `--header-shadow` |
| `theme-palette` | `default`, `soft` | `--status-success`, `--status-warning`, `--status-danger`, `--status-info`, `--chart-1`..`--chart-5` |
| `theme-font` | `inter`, `sans`, `mono`, `serif` | `--font-body` (`--font-sans`) |

## Built-In Behaviors

- **Keyboard Shortcut:** `Ctrl+D` toggles light/dark theme globally.
- **Declarative Controls:** Elements with `[data-theme-mode]`, `[data-theme-style]`, `[data-theme-palette]`, or `[data-theme-font]` automatically receive `data-active` and `aria-pressed="true"` when active.
- **Adaptive Classes:** Use `.lazy-surface` on cards/overlays and `.lazy-control` on inputs/secondary buttons so borders and shadows respond automatically to `theme-style`.
