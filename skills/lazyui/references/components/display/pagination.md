---
title: Pagination
description: Adaptive pagination component supporting Laravel LengthAwarePaginator/Paginator, manual total/page counts, wire:navigate links, Livewire WithPagination, and outline/filled variants.
category: Display
component: <x-lazy::pagination>
---

# Pagination

```bash
php artisan lazy:component pagination
```

## Basic Usage

```blade
<x-lazy::pagination :paginator="$users" />
```

## Livewire & `wire:navigate`

```blade
<x-lazy::pagination :paginator="$users" navigate />
<x-lazy::pagination :paginator="$this->users" livewire />
```

## Manual / Stateless

```blade
<x-lazy::pagination :total="120" :per-page="10" :current-page="4" variant="filled" shape="pill" />
```
