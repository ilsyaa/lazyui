---
title: DataTable
description: Zero-JS, slot-composed DataTables.net v2 integration styled with LazyUI semantic tokens, supporting dark/light modes, CSR HTML tables, and pure-JSON Laravel Yajra SSR.
category: External
component: <x-lazy::datatable>
---

## Installation

```bash
php artisan lazy:component datatable
npm install datatables.net
```

---

## Root Props (`<x-lazy::datatable>`)

| Prop | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string \| null` | auto | Table element ID (used for external `for="table-id"` controls and `LazyDataTable.get(id)`). |
| `src` | `string \| null` | `null` | Ajax JSON endpoint URL (e.g., Yajra `DataTables::eloquent($query)->toJson()`). |
| `serverSide` | `bool` | `false` | Enables DataTables `serverSide: true` processing when `src` is provided. |
| `order` | `array \| null` | `null` | Initial sort order by index (`[[0, 'asc']]`) or column `data`/`name` key (`[['name', 'asc']]`). Automatically shifted when bulk/expand columns exist. |
| `pageLength` | `int` | `10` | Default number of rows per page. |
| `stateSave` | `bool` | `false` | Persists page, search, column visibility, and ordering in `localStorage`. |
| `rowKey` | `string` | `'id'` | JSON row key (or `data-row-id` on `<tr>`) for row selection. |
| `columnControl` | `'top' \| 'bottom' \| bool \| null` | `null` | Enables per-column search globally and sets its position (`'top'` in `<thead>` or `'bottom'` in `<tfoot>`; `true` = `'top'`). Also activates automatically at `'top'` if any `<x-lazy::datatable.column>` sets `control`. |
| `density` | `'compact' \| 'default' \| 'relaxed'` | `'default'` | Row, header, and footer padding density. |
| `border` | `'horizontal' \| 'dashed' \| 'full' \| 'none'` | `'horizontal'` | Controls row dividers, dashed dividers, full grid borders, or borderless rows. |
| `striped` | `bool` | `false` | Adds alternating row shading. |
| `hoverable` | `bool` | `true` | Highlights rows on pointer hover. |
| `config` | `array` | `[]` | Extra raw DataTables options merged into the instance config. |

---

## Slots

| Slot | Description |
| :--- | :--- |
| `header` | Optional top toolbar area (not rendered when omitted). Place `<x-lazy::datatable.search>`, `<x-lazy::datatable.filters>`, `<x-lazy::datatable.column-toggle>`, or regular `<x-lazy::button>` freely. |
| `columns` | Column definitions using `<x-lazy::datatable.column>` inside `<thead><tr>`. |
| `bulk` | Buttons rendered in the floating bulk actions bar when rows are selected. Automatically enables row selection checkboxes. |
| `footer` | Optional bottom bar (not rendered when omitted). Place `<x-lazy::datatable.length>`, `<x-lazy::datatable.info>`, and `<x-lazy::datatable.pagination>` freely. |
| default | Accepts `<x-lazy::datatable.expand>` and/or standard `<thead>` + `<tbody>` for client-side HTML tables. |

---

## Sub-Components

| Component | Props | Description |
| :--- | :--- | :--- |
| `<x-lazy::datatable.column>` | `data`, `name`, `label`, `align`, `orderable`, `searchable`, `control`, `hideable`, `visible`, `width` | Declares a column and optional custom cell Blade template. `name` defaults to `data` (only pass SQL `table.col` when using `JOIN`), `label` defaults to `Str::headline(data)`, `data` may be omitted for action columns. `control` accepts `true`, `'string'\|'number'\|'date'\|'datetime'`, `false`, or `null` (inherit root `columnControl`). |
| `<x-lazy::datatable.search>` | `placeholder`, `for` | Debounced global search input (`Escape` clears). |
| `<x-lazy::datatable.filters>` | `mode="popover\|collapse"`, `title`, `width`, `label`, `for` | Filter button + active filter count badge; sends `filters[name]` query params on change. Mode `collapse` docks cleanly below the table header. |
| `<x-lazy::datatable.column-toggle>` | `label`, `title`, `for` | Popover with checkboxes to toggle visibility of hideable columns. |
| `<x-lazy::datatable.length>` | `menu` (`[10, 25, 50, 100]`), `for` | Rows-per-page dropdown. |
| `<x-lazy::datatable.info>` | `for` | Live `Showing X–Y of Z` summary text. |
| `<x-lazy::datatable.pagination>` | `for` | Responsive page navigation pills. |
| `<x-lazy::datatable.expand>` | `mode="multi\|single"` | Enables expandable child rows automatically. Leave slot empty (`<x-lazy::datatable.expand />`) for auto-grid. |

---

## Placeholder & Declarative Delete Contract (Zero JS)

- **`{row.<field>}` / `{row.<nested.field>}`**: Reads directly from the JSON row returned by `:src` (HTML-escaped including single/double quotes). Unique `id` and `aria-controls` suffixes are automatically appended per row so components like `<x-lazy::dropdown>` never produce duplicate DOM IDs.
- **`:row.<field>` / `:row.<nested.field>`**: URL-safe placeholder alias for Laravel named routes such as `:href="route('users.show', ':row.id')"` or query strings `route('orders.index', ['user' => ':row.id'])` (handles both `:row.*` and URL-encoded `%3Arow.*`, replacing with `encodeURIComponent`).
- **`{value}`**: Reads the current column's cell value (`data`).
- **`{bulk.ids}` & `{bulk.count}`**: Used on bulk buttons inside `<x-slot:bulk>`.
- **Unified `data-dt-delete`:**
  - Single row: `data-dt-delete="{row.id}" data-dt-url="{{ route('users.destroy') }}" data-dt-confirm="Delete {row.name}?"`
  - Bulk selected: `data-dt-delete="{bulk.ids}" data-dt-url="{{ route('users.destroy') }}" data-dt-confirm="Delete {bulk.count} selected users?"`
  - Both show `LazyAlert.danger`, send `DELETE` with JSON `{ "ids": [...] }` and CSRF header, reload the table, and display `LazyToast.success`.

---

## Full-Feature SSR Example (Zero JS)

```blade
<x-lazy::datatable
    id="users-table"
    :src="route('users.index')"
    :server-side="true"
    :order="[['name', 'asc']]"
    column-control="top"
>
    <x-slot:header>
        <x-lazy::datatable.search placeholder="Search users..." class="w-full sm:w-64" />

        <div class="flex flex-wrap items-center gap-2">
            <x-lazy::datatable.filters mode="collapse" title="Filter users">
                <x-lazy::select name="department_id" label="Department" size="sm" native :options="$departments" />
            </x-lazy::datatable.filters>

            <x-lazy::datatable.column-toggle />

            <x-lazy::button size="sm" variant="secondary" :href="route('users.create')" wire:navigate>
                Add User
            </x-lazy::button>
        </div>
    </x-slot:header>

    <x-slot:columns>
        <x-lazy::datatable.column data="name" label="User" control="string">
            <div class="min-w-0">
                <p class="truncate font-medium text-primary">{row.name}</p>
                <p class="truncate text-xs text-muted">{row.email}</p>
            </div>
        </x-lazy::datatable.column>

        <x-lazy::datatable.column data="department_name" name="departments.name" label="Department" :control="false" />
        <x-lazy::datatable.column data="role" />
        <x-lazy::datatable.column data="salary" align="end" control="number" />
        <x-lazy::datatable.column data="status" align="center" :control="false">
            <x-lazy::badge size="xs">{value}</x-lazy::badge>
        </x-lazy::datatable.column>

        <x-lazy::datatable.column label="Action" align="center" :orderable="false" :searchable="false" :hideable="false">
            <x-lazy::dropdown position="bottom-end" width="w-40">
                {{-- Named route (:row.id) or direct URL ({row.id}) --}}
                <x-lazy::dropdown.item :href="route('users.show', ':row.id')" :navigate="true">View</x-lazy::dropdown.item>
                <x-lazy::dropdown.item href="/users/{row.id}/edit" :navigate="true">Edit</x-lazy::dropdown.item>
                <x-lazy::dropdown.separator />
                <x-lazy::dropdown.item
                    variant="danger"
                    data-dt-delete="{row.id}"
                    data-dt-url="{{ route('users.destroy') }}"
                    data-dt-confirm="Delete {row.name}?"
                >
                    Delete
                </x-lazy::dropdown.item>
            </x-lazy::dropdown>
        </x-lazy::datatable.column>
    </x-slot:columns>

    <x-lazy::datatable.expand mode="single">
        <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
                <div class="text-[11px] font-medium text-muted">Department</div>
                <div class="mt-0.5 text-xs text-primary">{row.department_name}</div>
            </div>
            <div>
                <div class="text-[11px] font-medium text-muted">Joined</div>
                <div class="mt-0.5 text-xs text-primary">{row.joined_at}</div>
            </div>
        </div>
    </x-lazy::datatable.expand>

    <x-slot:bulk>
        <x-lazy::button
            size="xs"
            variant="danger"
            data-dt-delete="{bulk.ids}"
            data-dt-url="{{ route('users.destroy') }}"
            data-dt-confirm="Delete {bulk.count} selected users?"
        >
            Delete Selected
        </x-lazy::button>
    </x-slot:bulk>

    <x-slot:footer>
        <div class="flex items-center gap-3">
            <x-lazy::datatable.length :menu="[10, 25, 50, 100]" />
            <x-lazy::datatable.info />
        </div>
        <x-lazy::datatable.pagination />
    </x-slot:footer>
</x-lazy::datatable>
```

---

## External Controls (`for="table-id"`)

Any control (`search`, `filters`, `column-toggle`, `length`, `info`, `pagination`) can be placed outside `<x-lazy::datatable>` by passing `for="users-table"`:

```blade
<div class="mb-4 flex items-center justify-between gap-3">
    <x-lazy::datatable.search for="users-table" placeholder="Search users..." />
    <x-lazy::datatable.column-toggle for="users-table" />
</div>

<x-lazy::datatable id="users-table" :src="route('users.index')" :server-side="true">
    <x-slot:columns>
        <x-lazy::datatable.column data="name" />
        <x-lazy::datatable.column data="email" />
    </x-slot:columns>
</x-lazy::datatable>
```

---

## JavaScript API (Optional Escape Hatch)

For custom non-delete bulk actions (`data-dt-bulk-action="..."`) or programmatic DataTables v2 access:

```js
const table = LazyDataTable.get('users-table');

if (table) {
    table.onBulk({
        activate: async (ids, { clearSelection, reload }) => {
            clearSelection();
            reload();
        },
    });

    table.on('ready', ({ instance }) => console.log('Ready:', instance));
    table.on('expand', ({ shown, data }) => console.log('Expanded:', shown, data));

    table.reload();
    table.setExpandMode('single');
    table.setColumnControlPosition('bottom');
    table.dt?.search('engineering').draw();
}
```
