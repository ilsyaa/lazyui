---
title: Breadcrumb
description: Hierarchical page navigation with chevron, slash, dot, or arrow separators, icon support, and wire:navigate integration.
category: Display
component: <x-lazy::breadcrumb>
---

## Props `<x-lazy::breadcrumb>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `separator` | `'chevron'\|'slash'\|'dot'\|'arrow'` | `'chevron'` | Separator style between breadcrumb items. |

## Props `<x-lazy::breadcrumb.item>`

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `href` | `string\|null` | `null` | Target URL (renders as `<a>` when provided and not `active`). |
| `active` | `bool` | `false` | Marks the current active page (`aria-current="page"`). |
| `navigate` | `bool` | `false` | Adds `wire:navigate` to the link for Livewire SPA transitions. |
