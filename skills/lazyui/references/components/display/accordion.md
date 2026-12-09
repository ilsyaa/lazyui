---
title: Accordion
description: Collapsible stacked panels with smooth height animation, single/multiple modes, grouped/separated/ghost variants, and keyboard navigation.
category: Display
component: <x-lazy::accordion>
---

## Props `<x-lazy::accordion>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string\|null` | `auto` | Unique ID for the `LazyAccordion` JS API. |
| `variant` | `string` | `'default'` | `default` (grouped card), `separated`, or `ghost`. |
| `multiple` | `bool` | `false` | Allow multiple items to be open at the same time. |
| `iconType` | `string` | `'chevron'` | Indicator icon style: `'chevron'` or `'plus'`. |
| `iconPosition` | `string` | `'right'` | Indicator icon position: `'right'` or `'left'`. |

## Props `<x-lazy::accordion.item>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string\|null` | `auto` | Unique item ID. |
| `title` | `string\|null` | `null` | Accordion trigger title. |
| `description` | `string\|null` | `null` | Short subtitle below the title (optional). |
| `open` | `bool` | `false` | Open by default during SSR. |
| `disabled` | `bool` | `false` | Disable the item. |

---

## Slots `<x-lazy::accordion.item>`

| Slot | Description |
| :--- | :--- |
| `default` | Collapsible panel content. |
| `icon` | Leading icon to the left of the title (`16×16px`). |
| `heading` | Replaces the entire trigger title content with custom markup. |

---

## JavaScript API & Events

```js
const accordion = LazyAccordion.get('accordion-id');

if (accordion) {
    accordion.on('opened', ({ id }) => console.log('Opened:', id));
    accordion.on('closed', ({ id }) => console.log('Closed:', id));

    accordion.open('item-id');
    accordion.toggle('item-id');
    accordion.openAll();
    accordion.closeAll();
}
```

* `lazy-accordion-opened` (`accordion.on('opened', fn)`) — Dispatched when an item opens (`{ id }`).
* `lazy-accordion-closed` (`accordion.on('closed', fn)`) — Dispatched when an item closes (`{ id }`).
