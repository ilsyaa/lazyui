---
title: Callout
description: Inline static banner for notices, tips, warnings, and errors with surface/outline/bar appearances, custom icon & actions slots, and optional dismiss button.
category: Display
component: <x-lazy::callout>
---

# Callout

```bash
php artisan lazy:component callout
```

## Basic Usage

```blade
<x-lazy::callout variant="info" title="New billing cycle">
    Your workspace will renew automatically on the 1st of next month.
</x-lazy::callout>
```

## Variants & Appearances

```blade
<x-lazy::callout variant="success" title="Saved">Profile updated.</x-lazy::callout>
<x-lazy::callout variant="warning" appearance="outline" title="Storage almost full">Upgrade soon.</x-lazy::callout>
<x-lazy::callout variant="danger" appearance="bar" title="API key expired" dismissible>
    Regenerate your key to restore webhooks.
</x-lazy::callout>
```
