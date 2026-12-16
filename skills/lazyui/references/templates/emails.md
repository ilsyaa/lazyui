---
title: Email Templates
description: 19 plug-and-play monochrome Blade email templates + shared layout across Auth & Security, Team, Billing, and Broadcast.
template: emails
---

# Template: `emails` (Transactional & Broadcast Email Templates)

A complete suite of 19 email-client-safe monochrome Blade views + 1 shared base layout published into `resources/views/emails/` (or a custom folder via `--resource=`). Every view exposes clean placeholder variables with safe defaults so you can pass data directly from Laravel `Mailable` or `Notification` classes without editing HTML.

## Generation

```bash
php artisan lazy:template emails --no-interaction
```

With a custom folder (`resources/views/mail/`):

```bash
php artisan lazy:template emails --resource=mail --force --no-interaction
```

## Required Components

None (`requires: []`). Email views use inline CSS and HTML presentation tables so they render reliably in Gmail, Outlook, Apple Mail, Yahoo, and Fastmail with zero frontend build dependencies.

## Generated Files

- **Layout (`resources/views/emails/layout.blade.php`):** Shared monochrome email shell with preheader, brand logo/monogram, card container, progressive dark mode (`prefers-color-scheme: dark`), support email, company address, and optional unsubscribe link.
- **Auth & Security (`auth/` — 8 templates):**
  - `verify-email.blade.php` — Account email verification (`$userName`, `$actionUrl`, `$expiresIn`)
  - `reset-password.blade.php` — Password reset link (`$userName`, `$actionUrl`, `$expiresIn`)
  - `otp.blade.php` — One-time 6-digit / 2FA code (`$userName`, `$code`, `$purpose`, `$expiresIn`)
  - `magic-link.blade.php` — Passwordless sign-in link (`$userName`, `$actionUrl`, `$expiresIn`, `$device`, `$ipAddress`)
  - `welcome.blade.php` — Welcome & onboarding checklist (`$userName`, `$steps`, `$actionText`, `$actionUrl`)
  - `password-changed.blade.php` — Security confirmation (`$userName`, `$changedAt`, `$device`, `$ipAddress`, `$resetUrl`)
  - `login-alert.blade.php` — New device/location sign-in alert (`$userName`, `$loginAt`, `$device`, `$location`, `$ipAddress`, `$securityUrl`)
  - `email-changed.blade.php` — Email address update notice/confirmation (`$userName`, `$oldEmail`, `$newEmail`, `$actionUrl`, `$expiresIn`)
- **Team & Workspace (`team/` — 3 templates):**
  - `invitation.blade.php` — Workspace invitation (`$inviterName`, `$teamName`, `$role`, `$messageNote`, `$actionUrl`, `$expiresIn`)
  - `role-updated.blade.php` — Role/permission update (`$userName`, `$teamName`, `$oldRole`, `$newRole`, `$changedBy`, `$actionUrl`)
  - `member-removed.blade.php` — Access removed notice (`$userName`, `$teamName`, `$reason`)
- **Billing & Transactional (`billing/` — 4 templates):**
  - `invoice-receipt.blade.php` — Payment receipt with itemized table (`$userName`, `$invoiceNumber`, `$paidAt`, `$paymentMethod`, `$items`, `$subtotal`, `$tax`, `$total`, `$invoiceUrl`)
  - `payment-failed.blade.php` — Failed charge & retry alert (`$userName`, `$planName`, `$amount`, `$paymentMethod`, `$failureReason`, `$nextRetryAt`, `$billingUrl`)
  - `subscription-status.blade.php` — Plan activation, renewal, trial ending, or cancellation (`$userName`, `$badge`, `$planName`, `$amount`, `$periodEnd`, `$actionUrl`)
  - `order-confirmation.blade.php` — Order receipt (`$userName`, `$orderNumber`, `$orderedAt`, `$status`, `$items`, `$total`, `$actionUrl`)
- **Broadcast & Product (`broadcast/` — 4 templates):**
  - `announcement.blade.php` — General broadcast / campaign (`$badge`, `$headline`, `$lead`, `$paragraphs`, `$highlights`, `$actionText`, `$actionUrl`, `$unsubscribeUrl`)
  - `changelog.blade.php` — Product updates / release notes (`$version`, `$releaseTitle`, `$releaseDate`, `$intro`, `$changes`, `$actionUrl`, `$unsubscribeUrl`)
  - `maintenance.blade.php` — Scheduled maintenance / incident notice (`$badge`, `$headline`, `$windowStart`, `$windowEnd`, `$timezone`, `$impact`, `$affectedServices`, `$statusUrl`)
  - `re-engagement.blade.php` — Trial ending / win-back with optional promo code (`$userName`, `$badge`, `$headline`, `$body`, `$promoCode`, `$promoNote`, `$actionUrl`, `$unsubscribeUrl`)

## Laravel Usage

```php
// In a Mailable
public function content(): Content
{
    return new Content(
        view: 'emails.auth.otp',
        with: [
            'userName' => $this->user->name,
            'code' => $this->code,
            'expiresIn' => '10 minutes',
        ],
    );
}

// In a Notification
public function toMail(object $notifiable): MailMessage
{
    return (new MailMessage)
        ->subject('Reset your password')
        ->view('emails.auth.reset-password', [
            'userName' => $notifiable->name,
            'actionUrl' => $this->url,
            'expiresIn' => '60 minutes',
        ]);
}
```
