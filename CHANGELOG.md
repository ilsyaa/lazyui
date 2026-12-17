# Changelog

All notable changes to `velixs/lazyui` will be documented in this file.

## v1.1.1 - 2026-12-17

### Added
- **Avatar Upload Component (`<x-lazy::avatar-upload>`):** Added zero-dependency avatar and workspace icon upload component (`php artisan lazy:component avatar-upload`) with instant client-side preview, drag & drop, initials fallback, `default` and `compact` variants, `circle`/`square` shapes, adaptive input surface styling (`shadow`, `border`, `flat`), secondary upload button, Motion spring transitions, and `window.LazyAvatarUpload` JS API.
- **Multi-Mode Upload Support:** Supports Standard Laravel Forms (with automatic `remove_{name}` hidden flag), Livewire `wire:model` (`lw.upload` / `lw.removeUpload`), and direct S3/R2 Presigned PUT uploads (`presignUrl`) with circular SVG progress ring, indeterminate spinner, and button `Uploading...` (`uploadingLabel`) loading state.
- **Docs & Skill References:** Added `/docs/input/avatar-upload` specification, interactive live presigned upload demo (`/docs/demo/presign`), and AI skill reference (`references/components/input/avatar-upload.md`).

## v1.1.0 - 2026-12-17

### Added
- **Email Templates (`php artisan lazy:template emails`):** Added 19 plug-and-play monochrome Blade email templates + shared email-client-safe layout (`auth/`, `team/`, `billing/`, `broadcast/`) with interactive docs previewer.
- **Pinnable Navigation Items (`<x-lazy::layout.nav pinnable>`):** Opt-in sidebar item pinning with `pin-id`, `pin-label`, `max-pins`, `localStorage` persistence, and `window.LazyNav` JS API.
- **Remote Loading States & Search Polish (`select` & `autocomplete`):** Added `loadingText`, `emptyText`, and clear-search support for async remote option loading, plus a redesigned inset search bar on `select`.
- **Top-Layer Floating Manager (`core/floating.js`):** Added native `popover="manual"` Top Layer positioning across floating components (`select`, `autocomplete`, `date-picker`, `time-picker`, `color-picker`, `dropdown`, `popover`, `context-menu`, `dialog`, `sheet`, `toast`, `tiptap`, `tiptap-document`, `datatable`).
- **Landing & Docs Updates:** Redesigned welcome showcase with interactive component workbench, SEO meta tags, Open Graph image, and updated skill references (`emails.md`, `nav.md`, `select.md`, `autocomplete.md`).

### Fixed
- **Pinnable Nav Polish (`layout.css`, `group.blade.php`):** Synchronized hover transitions for badge fade-out and pin button reveal without layout shift, fixed Tailwind v4 `translate` vertical centering on `.lazy-nav-pin-btn`, and added `data-lazy-nav-icon` to collapsible group summaries so pinned sub-items inherit their parent group icon.
- **DataTables (`datatable.js`):** Fixed `tn/18: Incorrect column count` error on browser Back navigation after `wire:navigate` by resetting stale DataTable markup during cleanup and re-initialization.
- **Floating Overlay Clipping:** Prevented dropdowns, selects, and pickers from being clipped inside `<x-lazy::dialog>`, `<x-lazy::sheet>`, and `overflow-hidden` containers.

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
