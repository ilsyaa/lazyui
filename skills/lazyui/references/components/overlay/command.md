# Command (`<x-lazy::command>`)

Publish with:
```bash
php artisan lazy:component command
```

Command palette (`⌘K` / `Ctrl+K`) and inline search component featuring scope filter chips, live group counts, match highlighting, keyboard navigation, and optional async remote search.

## Usage

```blade
<x-lazy::command
    id="app-command"
    shortcut="k"
    :scopes="[
        ['value' => 'people', 'label' => 'People'],
        ['value' => 'files', 'label' => 'Files'],
    ]"
>
    <x-slot:trigger>
        <x-lazy::button variant="secondary" size="sm">Search (⌘K)</x-lazy::button>
    </x-slot:trigger>

    <x-lazy::command.group label="People">
        <x-lazy::command.item scope="people" subtitle="alya@lazyui.dev" meta="4">Alya Putri</x-lazy::command.item>
    </x-lazy::command.group>

    <x-lazy::command.group label="Quick actions">
        <x-lazy::command.item kbd="N" onclick="createNew()">New Project</x-lazy::command.item>
    </x-lazy::command.group>
</x-lazy::command>
```

## Async / SSR Endpoint (`src`)

Pass `:src="route('search.command')"` so `command.js` fetches `GET {src}?q=...&scope=...` (with debounce + `AbortController`) and expects JSON:

```json
{
    "groups": [
        {
            "label": "Users",
            "items": [
                { "value": "user:1", "scope": "users", "title": "Alya Putri", "subtitle": "alya@lazyui.dev", "meta": "Design", "kbd": "↵", "href": "/users/1" }
            ]
        }
    ]
}
```

## Props, Events & JS API

- `<x-lazy::command>`: `id`, `placeholder`, `inline` (`bool`), `shortcut` (`'k'` or `false`), `scopes` (`array`), `scopesLabel`, `src` (`?q=...&scope=...`), `debounce` (`200`), `width` (`max-w-xl`), `maxHeight`, `emptyText`
- `<x-lazy::command.group>`: `label`, `count` (`bool`, default `true`)
- `<x-lazy::command.item>`: `value`, `scope`, `subtitle`, `meta`, `kbd`, `keywords`, `href`, `navigate`, `keepOpen`, `disabled`, slots `icon` & `tree`
- Trigger attribute anywhere: `data-lazy-command-open="app-command"`
- Events (`lazy-command-*`): `open` (`{ id }`), `search` (`{ id, query, scopes }`), `select` (`{ id, value, label, item }`), `close` (`{ id }`)
- Always resolve the instance via `LazyCommand.get(id)` (static `LazyCommand.open()` / `LazyCommand.setQuery()` do not exist):
  - `cmd.open()`, `cmd.close()`, `cmd.toggle()`, `cmd.setQuery(query)`, `cmd.setScope(scope)`, `cmd.setResults(groupsOrItems)`
  - `cmd.on(event, handler)` → returns `unsubscribe()`, `cmd.off(event, handler)`

```js
const cmd = LazyCommand.get('app-command');

if (cmd) {
    cmd.on('select', ({ value, label }) => {
        console.log('Selected:', value, label);
    });

    cmd.on('search', ({ query, scopes }) => {
        console.log('Query:', query, 'Scopes:', scopes);
    });

    cmd.open();
    cmd.setScope('people');
    cmd.setQuery('alya');
}
```
