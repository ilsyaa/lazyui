---
title: Tabs
description: Tab component with 3 variants (pill, underline, vertical), Motion spring sliding active indicator, keyboard navigation, and route-link support.
category: Display
component: <x-lazy::tabs>
---

## Props `<x-lazy::tabs>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string\|null` | `auto` | Unique ID for the `LazyTabs` JS API. |
| `default` | `string\|null` | *first tab* | Initial active tab name. |
| `variant` | `string` | `'pill'` | `pill`, `underline`, or `vertical`. |
| `size` | `string` | `'md'` | `sm`, `md`, `lg`. |
| `hash` | `bool` | `false` | Sync the active tab to the URL hash (`#tab-name`). |
| `persist` | `string\|null` | `null` | Persist the last active tab in `localStorage` under this key. |

## Props `<x-lazy::tabs.tab>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `name` | `string` | *(required)* | Unique tab key (matches `name` on `<x-lazy::tabs.panel>`). |
| `badge` | `string\|int\|null` | `null` | Small number/badge to the right of the tab label. |
| `href` | `string\|null` | `null` | Turn the tab into a route navigation link instead of switching panels. |
| `navigate` | `bool` | `false` | Add `wire:navigate` when `href` is provided. |
| `active` | `bool` | `false` | Manually mark as active (useful in `href` link mode). |
| `disabled` | `bool` | `false` | Disable the tab. |

---

## JavaScript API & Events

```js
const tabs = LazyTabs.get('my-tabs');

if (tabs) {
    tabs.on('change', ({ tab }) => console.log('Switched to:', tab));
    tabs.select('security');
    console.log('Active:', tabs.active());
}
```

* `lazy-tabs-change` (`tabs.on('change', fn)`) — Dispatched when the active tab changes (`{ id, tab }`).
