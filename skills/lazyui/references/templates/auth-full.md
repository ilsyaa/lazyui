---
title: Auth Full-Screen Template
description: Centered full-screen monochrome authentication Blade views (login, register, forgot-password, reset-password, verify-email, confirm-password, two-factor-challenge) with Route::view() routes and no controller.
template: auth-full
---

# Template: `auth-full` (Full-Screen Authentication)

Standalone centered full-screen authentication template built with LazyUI Blade components (`<x-lazy::form>`, `<x-lazy::input>`, `<x-lazy::checkbox>`, `<x-lazy::button shape="pill">`, `<x-lazy::otp-input>`, `<x-lazy::toast>`). Generates pure Blade views and `Route::view(...)` routes with no controller so you can wire your own auth backend (Laravel Fortify, Breeze, or custom actions).

## Generation

```bash
php artisan lazy:template auth-full \
    --resource=auth \
    --force \
    --no-interaction
```

With a panel prefix (e.g., `admin`):

```bash
php artisan lazy:template auth-full \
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
  - `layout.blade.php` — Standalone full-viewport centered layout with subtle monochrome ambient corner glows, top-left Back pill, theme toggle, centered brand icon badge, and `<x-lazy::toast />`.
  - `login.blade.php` — Email & `revealable` Password inputs, Remember me `<x-lazy::checkbox>`, Forgot password link, pill-shaped `Sign in` button, `or` divider, outline SSO button, and Terms/Privacy footer.
  - `register.blade.php` — Name, Email, Password, and Confirm password fields with pill-shaped submit button.
  - `forgot-password.blade.php` — Email reset link request form with back-to-login link.
  - `reset-password.blade.php` — Hidden reset token, Email, New password, and Confirm password form.
  - `verify-email.blade.php` — Email verification notice with resend verification email & log out actions.
  - `confirm-password.blade.php` — Password confirmation prompt before entering sensitive areas.
  - `two-factor-challenge.blade.php` — 6-digit `<x-lazy::otp-input>` challenge with toggleable recovery code input.
- **Routes (`routes/{panel}.php` or `routes/web.php`):**
  - Appends an idempotent `Route::prefix(...)->name(...)->group(...)` using `Route::view(...)` for `login`, `register`, `forgot-password` (`password.request`), `reset-password/{token}` (`password.reset`), `verify-email` (`verification.notice`), `confirm-password` (`password.confirm`), and `two-factor-challenge` (`two-factor.login`).
  - **No controller is generated.** Point the form `action` attributes to your authentication POST endpoints (e.g., Fortify or custom controllers).
