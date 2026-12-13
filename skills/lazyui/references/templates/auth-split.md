---
title: Auth Split-Screen Template
description: Monochrome split-screen authentication Blade views (login, register, forgot-password, reset-password) with Route::view() routes and no controller.
template: auth-split
---

# Template: `auth-split` (Split-Screen Authentication)

Standalone monochrome split-screen authentication template built with LazyUI Blade components (`<x-lazy::form>`, `<x-lazy::input>`, `<x-lazy::checkbox>`, `<x-lazy::button>`, `<x-lazy::toast>`). Generates pure Blade views and `Route::view(...)` routes with no controller so you can wire your own auth backend (Laravel Fortify, Breeze, or custom actions).

## Generation

```bash
php artisan lazy:template auth-split \
    --resource=auth \
    --force \
    --no-interaction
```

With a panel prefix (e.g., `admin`):

```bash
php artisan lazy:template auth-split \
    --resource=auth \
    --panel=admin \
    --force \
    --no-interaction
```

## Required Components

Automatically checked/published via `template.json`:
`alert`, `button`, `checkbox`, `form`, `input`, `otp-input`, `toast`.

## Generated Files

- **Views (`resources/views/{panel?}/{resource}/`):**
  - `layout.blade.php` — Standalone guest layout (`lg:grid-cols-2`) with compact centered form column on the left, animated Bayer-dithered pixel space canvas (`<canvas data-lazy-auth-pixels>`) with `@persist('auth-split-art')` on the right, theme toggle, and `<x-lazy::toast />`.
  - `login.blade.php` — Email (`<x-slot:icon>`), Password (`revealable` + `label-trailing` Forgot password link), Remember me `<x-lazy::checkbox>`, primary Login button, Sign up link, divider, and outline OAuth button.
  - `register.blade.php` — Name, Email, Password, and Confirm password fields using `<x-lazy::input>`.
  - `forgot-password.blade.php` — Email reset link request form with back-to-login link.
  - `reset-password.blade.php` — Hidden reset token, Email, New password, and Confirm password form.
  - `verify-email.blade.php` — Email verification notice with resend verification email & log out actions.
  - `confirm-password.blade.php` — Password confirmation prompt before entering sensitive areas.
  - `two-factor-challenge.blade.php` — 6-digit `<x-lazy::otp-input>` challenge with toggleable recovery code input.
- **Routes (`routes/{panel}.php` or `routes/web.php`):**
  - Appends an idempotent `Route::prefix(...)->name(...)->group(...)` using `Route::view(...)` for `login`, `register`, `forgot-password` (`password.request`), `reset-password/{token}` (`password.reset`), `verify-email` (`verification.notice`), `confirm-password` (`password.confirm`), and `two-factor-challenge` (`two-factor.login`).
  - **No controller is generated.** Point the form `action` attributes to your authentication POST endpoints (e.g., Fortify or custom controllers).
