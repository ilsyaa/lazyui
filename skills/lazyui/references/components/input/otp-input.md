---
title: OTP Input
description: Verification code / PIN input with auto-advance, full-code paste, separator groups, mask mode, and completion events.
category: Input
component: <x-lazy::otp-input>
---

# OTP Input

```bash
php artisan lazy:component otp-input
```

## Basic Usage

```blade
<x-lazy::otp-input
    name="otp"
    label="Verification code"
    hint="Enter the 6-digit code sent to your email."
    required
/>
```

## Separator, Alphanumeric & Masked PIN

```blade
<x-lazy::otp-input name="code" separator-at="3" />
<x-lazy::otp-input name="license" type="alphanumeric" uppercase length="6" separator-at="3" />
<x-lazy::otp-input name="pin" length="4" mask variant="filled" />
```

## Events & JS API

- Events (`lazy-otp-*`): `change` (`{ id, value, complete }`), `complete` (`{ id, value }`)
- Instance API (`LazyOtpInput.get(id)`): `.getValue()`, `.setValue(value, emitEvents)`, `.clear(focusFirst)`, `.focus(index)`, `.on(event, handler)`, `.off(event, handler)`

```js
const otp = LazyOtpInput.get('verify-otp');

if (otp) {
    otp.on('complete', ({ value }) => {
        console.log('Completed code:', value);
    });

    otp.clear();
}
```
