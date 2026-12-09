---
title: Layout Container
description: Responsive content wrapper with configurable max-width, auto-centering, and optional padding.
category: Layout
component: <x-lazy::layout.container>
---

# Layout Container

The **Layout Container** component (`<x-lazy::layout.container>`) constrains the maximum width of content so it remains comfortable to read on wide screens without sticking to one side.

## Installation

```bash
php artisan lazy:component layout
```

Published file:
* `resources/views/lazy-components/layout/container.blade.php`

---

## Basic Usage

```blade
<x-lazy::layout.container>
    {{-- Page content --}}
</x-lazy::layout.container>
```

---

## Sizes (`size`)

```blade
<x-lazy::layout.container size="sm">max-w-2xl</x-lazy::layout.container>
<x-lazy::layout.container size="md">max-w-4xl</x-lazy::layout.container>
<x-lazy::layout.container size="lg">max-w-5xl (default)</x-lazy::layout.container>
<x-lazy::layout.container size="xl">max-w-7xl</x-lazy::layout.container>
<x-lazy::layout.container size="2xl">max-w-[1440px]</x-lazy::layout.container>
<x-lazy::layout.container size="wide">max-w-[1600px]</x-lazy::layout.container>
<x-lazy::layout.container size="full">max-w-none</x-lazy::layout.container>
```

---

## Props `<x-lazy::layout.container>`

| Prop | Default | Options | Description |
| :--- | :--- | :--- | :--- |
| `size` | `'lg'` | `'sm'`, `'md'`, `'lg'`, `'xl'`, `'full'` | Maximum width constraint for the container |
| `centered` | `true` | `bool` | Adds `mx-auto` to center the content horizontally |
| `padded` | `false` | `bool` | Adds responsive horizontal padding (`px-4 sm:px-6 lg:px-8`) |
