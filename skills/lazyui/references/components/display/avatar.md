# Avatar (`<x-lazy::avatar>`)

Publish with:
```bash
php artisan lazy:component avatar
```

Zero-JS user avatar with automatic initials derivation, `onerror` fallback, sizes (`xs`–`xl`), shapes (`circle`, `square`), presence status indicators, and stacked `<x-lazy::avatar.group>`.

## Usage

```blade
<x-lazy::avatar src="{{ $user->avatar_url }}" :name="$user->name" status="online" />

<x-lazy::avatar.group size="sm" :remainder="3">
    <x-lazy::avatar name="Alya Putri" variant="accent" />
    <x-lazy::avatar name="Raka Pratama" variant="info" />
    <x-lazy::avatar name="Nadia Kusuma" variant="success" />
</x-lazy::avatar.group>
```

## Props

- `<x-lazy::avatar>`: `src`, `alt`, `name`, `initials`, `size` (`xs|sm|md|lg|xl`), `shape` (`circle|square`), `variant` (`default|accent|info|success|warning|danger`), `status` (`online|away|busy|offline`), `href`, `navigate`, `ring`, slots `default` (icon fallback) & `badge`
- `<x-lazy::avatar.group>`: `size` (`xs|sm|md|lg|xl`), `remainder` (`int|string|null`)
