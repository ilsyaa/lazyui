---
title: Badge
description: Compact status and category label supporting semantic variants, soft/solid/outline appearances, status dots, icons, links, and removable tags.
category: Display
component: <x-lazy::badge>
---

## Props

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `variant` | `string` | `'default'` | `default`, `accent`, `success`, `warning`, `danger`, `info`. |
| `appearance` | `string` | `'soft'` | Color style: `soft`, `solid`, or `outline`. |
| `size` | `string` | `'md'` | `xs`, `sm`, `md`, `lg`. |
| `shape` | `string` | `'pill'` | `pill` (`rounded-full`) or `rounded` (`rounded-md`). |
| `dot` | `bool` | `false` | Display a status dot indicator to the left of the label. |
| `pulse` | `bool` | `false` | Halo ping effect on `dot` for live/active status. |
| `avatar` | `string\|null` | `null` | Small avatar image URL on the left side of the badge. |
| `href` | `string\|null` | `null` | Render as `<a>` when provided. |
| `navigate` | `bool` | `false` | Add `wire:navigate` to the link. |
| `removable` | `bool` | `false` | Show a remove button (`×`) and dispatch the `lazy-badge-remove` event. |

---

## Slots & Events

| Name | Description |
| :--- | :--- |
| `default` | Badge text. |
| `icon` | Leading icon to the left of the text. |
| `iconTrailing` | Trailing icon to the right of the text. |
| `lazy-badge-remove` | Cancelable DOM event fired when the remove button is clicked (`event.detail.badge`). |
