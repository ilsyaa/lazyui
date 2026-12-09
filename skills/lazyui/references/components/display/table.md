---
title: Table
description: Lightweight zero-JS HTML table with composable head/body/row/heading/cell/empty sub-components, striped/bordered/compact density, sticky header, and pagination footer.
category: Display
component: <x-lazy::table>
---

# Table

```bash
php artisan lazy:component table
```

## Basic Usage

```blade
<x-lazy::table>
    <x-lazy::table.head>
        <x-lazy::table.row>
            <x-lazy::table.heading>Member</x-lazy::table.heading>
            <x-lazy::table.heading>Role</x-lazy::table.heading>
            <x-lazy::table.heading align="end">Status</x-lazy::table.heading>
        </x-lazy::table.row>
    </x-lazy::table.head>
    <x-lazy::table.body>
        @forelse ($users as $user)
            <x-lazy::table.row>
                <x-lazy::table.cell>{{ $user->name }}</x-lazy::table.cell>
                <x-lazy::table.cell muted>{{ $user->role }}</x-lazy::table.cell>
                <x-lazy::table.cell align="end">
                    <x-lazy::badge variant="success">Active</x-lazy::badge>
                </x-lazy::table.cell>
            </x-lazy::table.row>
        @empty
            <x-lazy::table.empty colspan="3" title="No members yet" />
        @endforelse
    </x-lazy::table.body>
</x-lazy::table>
```

Use `<x-lazy::table>` for static or Livewire-paginated tables without DataTables.net overhead.
