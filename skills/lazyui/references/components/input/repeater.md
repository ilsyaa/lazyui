# Repeater (`<x-lazy::repeater>`)

Publish with:
```bash
php artisan lazy:component repeater
```

Dynamic form field repeater supporting add, clone (preserving live input/select values), remove, drag-and-drop & up/down reorder, collapsible rows, `card`/`inline` variants, min/max limits, and automatic Laravel array name indexing (`items[0][field]`, `items[1][field]`).

## Usage

```blade
<x-lazy::repeater id="invoice-items" name="items" label="Line Items" :min="1" :max="6" add-label="Add line item">
    <x-lazy::repeater.item title="Line Item" :index="0">
        <x-lazy::input label="Description" name="items[0][description]" size="sm" />
    </x-lazy::repeater.item>

    <x-slot:template>
        <x-lazy::repeater.item title="Line Item">
            <x-lazy::input label="Description" name="items[__INDEX__][description]" size="sm" />
        </x-lazy::repeater.item>
    </x-slot:template>
</x-lazy::repeater>
```

## Props, Events & JS API

- `<x-lazy::repeater>`: `id`, `name` (`'items'`), `variant` (`'card'|'inline'`), `label`, `hint`, `error`, `min` (`0`), `max` (`int|null`), `addLabel`, `emptyText`, `reorderable` (`true`, drag handle + up/down), `cloneable` (`true`), `collapsible` (`false`), slots `template` & `add`
- `<x-lazy::repeater.item>`: `title` (`'Item'`), `index` (`'__INDEX__'`), `collapsed` (`false`)
- Events (`lazy-repeater-*`): `add` (`{ id, index, item }`), `clone` (`{ id, index, item }`), `remove` (`{ id, index }`), `reorder` (`{ id, from, to }`), `change` (`{ id, count }`)
- Always resolve the instance via `LazyRepeater.get(id)` (static `LazyRepeater.add()` / `LazyRepeater.count()` do not exist):
  - `repeater.add()`, `repeater.clone(index)`, `repeater.remove(index)`, `repeater.move(from, to)`, `repeater.count()`
  - `repeater.on(event, handler)` → returns `unsubscribe()`, `repeater.off(event, handler)`

```js
const repeater = LazyRepeater.get('invoice-items');

if (repeater) {
    repeater.on('change', ({ count }) => {
        console.log('Total rows:', count);
    });

    repeater.on('reorder', ({ from, to }) => {
        console.log(`Reordered row ${from} -> ${to}`);
    });

    repeater.add();
    repeater.clone(0);
    repeater.move(0, 1);
    console.log('Rows:', repeater.count());
}
```
