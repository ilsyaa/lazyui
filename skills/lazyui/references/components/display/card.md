---
title: Card
description: Adaptive content card supporting headers, footers, flexible padding, and composable sub-components.
category: Display
component: <x-lazy::card>
---

# Card

The **Card** component (`<x-lazy::card>`) automatically adapts to light/dark themes and surface styles (`shadow`, `border`, `flat`) via `.lazy-surface`.

---

## Props `<x-lazy::card>`

| Prop | Default | Options | Description |
| :--- | :--- | :--- | :--- |
| `title` | `null` | `string \| null` | Short title in the header section |
| `description` | `null` | `string \| null` | Description below the title |
| `padding` | `'md'` | `'none'`, `'sm'`, `'md'`, `'lg'` | Internal card padding |
| `hover` | `false` | `bool` | Subtle lift effect on hover |

### Slots
* Default `$slot` — main card content
* `<x-slot:header>` — custom header (replaces `title` & `description`)
* `<x-slot:footer>` — footer with a `border-subtle` divider

### Sub-components (with `padding="none"`)
* `<x-lazy::card.header>`
* `<x-lazy::card.title>`
* `<x-lazy::card.description>`
* `<x-lazy::card.content>`
* `<x-lazy::card.footer>`
