---
title: HTTP Error Pages Template
description: Monochrome Laravel HTTP error pages (401, 402, 403, 404, 419, 429, 500, 503) installed directly into resources/views/errors/.
template: errors
---

# Template: `errors` (Laravel HTTP Error Pages)

Complete set of monochrome HTTP error pages installed directly into Laravel's standard `resources/views/errors/` directory, replacing default Laravel error screens automatically with zero routes or controllers.

## Generation

```bash
php artisan lazy:template errors --force --no-interaction
```

## Required Components

Automatically checked/published via `template.json`:
`button`.

## Generated Files

- **Layout:** `resources/views/errors/layout.blade.php` — Standalone full-viewport layout with subtle monochrome dot-grid backdrop, theme toggle, HTTP status badge, large tabular status numeral, and `<x-lazy::button>` actions.
- **8 HTTP Status Views (`resources/views/errors/`):**
  - `401.blade.php` — Unauthorized
  - `402.blade.php` — Payment Required
  - `403.blade.php` — Forbidden (supports `$exception->getMessage()`)
  - `404.blade.php` — Page Not Found
  - `419.blade.php` — Page Expired (includes Refresh page button)
  - `429.blade.php` — Too Many Requests
  - `500.blade.php` — Server Error (includes Try again button)
  - `503.blade.php` — Service Unavailable (supports `$exception->getMessage()` for maintenance mode)
