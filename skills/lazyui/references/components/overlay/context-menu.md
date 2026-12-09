# Context Menu (`<x-lazy::context-menu>`)

Publish with:
```bash
php artisan lazy:component context-menu
```

Right-click and mobile long-press (~480ms) floating menu with viewport-clamped pointer positioning, keyboard navigation (`ArrowUp`/`ArrowDown`/`ArrowRight`/`ArrowLeft`/`Enter`/`Escape`, `Shift+F10`), nested submenus, and multi-target row binding.

## Usage

```blade
<x-lazy::context-menu id="row-menu">
    <x-slot:trigger>
        <div class="rounded-xl border border-dashed p-6">Right-click or long-press here</div>
    </x-slot:trigger>

    <x-lazy::context-menu.label>Actions</x-lazy::context-menu.label>
    <x-lazy::context-menu.item kbd="⌘D">Duplicate</x-lazy::context-menu.item>
    <x-lazy::context-menu.submenu label="Export">
        <x-lazy::context-menu.item>PNG</x-lazy::context-menu.item>
        <x-lazy::context-menu.item>PDF</x-lazy::context-menu.item>
    </x-lazy::context-menu.submenu>
    <x-lazy::context-menu.separator />
    <x-lazy::context-menu.item variant="danger" kbd="⌫">Delete</x-lazy::context-menu.item>
</x-lazy::context-menu>
```

### Multi-Target Row Binding

```blade
<div data-lazy-context-menu="file-menu" data-context-payload='{"id":42}'>Row 42</div>

<x-lazy::context-menu id="file-menu">
    <x-lazy::context-menu.item>Open</x-lazy::context-menu.item>
    <x-lazy::context-menu.item variant="danger">Delete</x-lazy::context-menu.item>
</x-lazy::context-menu>
```

## Props, Events & JS API

- `<x-lazy::context-menu>`: `id`, `width` (`w-52`), `maxHeight`, `items` (array/JSON), `disabled` (`bool`)
- `<x-lazy::context-menu.item>`: `variant` (`default|danger`), `kbd`/`shortcut`, `description`, `checked` (`bool|null`), `href`, `navigate`, `keepOpen`, `disabled`
- Events (`lazy-context-menu-*`): `open` (`{ id, target, payload }`), `select` (`{ id, item, label, target, payload }`), `close` (`{ id }`)
- Always resolve the instance via `LazyContextMenu.get(id)` (plus `LazyContextMenu.closeAll()`):
  - `menu.open(x, y, targetEl?, payload?)`, `menu.close()`, `menu.getContext()` → `{ target, payload }`
  - `menu.on(event, handler)` → returns `unsubscribe()`, `menu.off(event, handler)`

```js
const menu = LazyContextMenu.get('file-menu');

if (menu) {
    menu.on('select', ({ label, payload, target }) => {
        console.log(`Action "${label}" on`, payload, target);
    });

    // Open programmatically near a button (e.g. mobile fallback)
    const rect = buttonEl.getBoundingClientRect();
    menu.open(rect.left, rect.bottom, buttonEl, { id: 42 });

    // Read active trigger context
    console.log(menu.getContext().payload);
}

// Close any open context menu on the page
LazyContextMenu.closeAll();
```
