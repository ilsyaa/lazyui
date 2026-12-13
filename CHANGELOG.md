# Changelog

All notable changes to `velixs/lazyui` will be documented in this file.

## v1.0.0 - 2026-12-14

Initial public release of **LazyUI** (`velixs/lazyui`) for Laravel, Tailwind CSS v4, and Vanilla JS.

### Components (43 Components)
- **Display:** `accordion`, `avatar`, `badge`, `breadcrumb`, `button`, `callout`, `card`, `pagination`, `stat`, `steps`, `table`, `tabs`, `timeline`.
- **Input & Form:** `autocomplete`, `checkbox`, `color-picker`, `date-picker`, `form`, `input`, `number-input`, `otp-input`, `radio`, `repeater`, `select`, `slider`, `switch`, `textarea`, `time-picker`.
- **Layout:** `layout.container`, `layout.nav` (with collapsible groups and sliding active/hover indicator).
- **Overlay:** `alert`, `command`, `context-menu`, `dialog`, `dropdown`, `popover`, `sheet`, `toast` (with `each`, `first`, and `summary` validation modes).
- **External Integrations:** `chart` (ApexCharts), `datatable` (DataTables.net + Yajra SSR), `filepond`, `tiptap`, `tiptap-document` (A4/Letter DOCX/PDF editor with AI writing tools).

### Layout Presets (`php artisan lazy:preset`)
- `sidebar-inset` — Collapsible sidebar with minimal icon rail and hover flyout.
- `topbar` — Horizontal navbar with nested dropdowns, Priority+ overflow, and auto-built mobile drawer.
- `dual-sidebar` — Full-height icon rail module switcher with collapsible secondary sidebar.
- `studio-rail` — Full-width topbar header with icon rail and floating searchable, collapsible panel card.

### Feature Templates (`php artisan lazy:template`)
- `crud` — Multi-page DataTable SSR CRUD (`index`, `create`, `show`, `edit`, `_form`) with model/table introspection.
- `crud-single` — Single-page DataTable SSR CRUD with slide-over Sheets and JSON endpoints.
- `auth-split` — Split-screen authentication views (`login`, `register`, `forgot-password`, `reset-password`, `verify-email`, `confirm-password`, `two-factor-challenge`) with an animated Bayer-dithered pixel canvas.
- `auth-full` — Centered full-screen authentication views with ambient monochrome glows.
- `errors` — Complete monochrome HTTP error pages (`401`, `402`, `403`, `404`, `419`, `429`, `500`, `503`) published directly to `resources/views/errors/`.

### CLI & AI Agent Tooling
- `lazy:install`, `lazy:component`, `lazy:preset`, `lazy:template`, and `lazy:skill` (publishes `SKILL.md` and component/preset/template references for AI coding agents).
