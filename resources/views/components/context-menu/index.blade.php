@props([
    'id' => null,
    'width' => 'w-52',
    'maxHeight' => 'max-h-[calc(100vh-2rem)]',
    'items' => [],
    'disabled' => false,
])

@php
    $menuId = $id ?? $attributes->get('id') ?? 'lazy-ctx-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $resolvedItems = is_string($items) ? json_decode($items, true) : $items;
    $resolvedItems = is_array($resolvedItems) ? $resolvedItems : [];
@endphp

<div
    id="{{ $menuId }}"
    data-lazy-context-menu-root
    data-disabled="{{ $disabled ? 'true' : 'false' }}"
    {{ $attributes->except(['id'])->class(['relative']) }}
>
    @isset($trigger)
        <div
            data-lazy-context-menu-trigger
            tabindex="{{ $disabled ? '-1' : '0' }}"
            aria-haspopup="menu"
            aria-controls="{{ $menuId }}-menu"
            style="-webkit-touch-callout: none;"
            class="select-none focus:outline-none"
        >
            {{ $trigger }}
        </div>
    @endisset

    <div
        id="{{ $menuId }}-menu"
        role="menu"
        data-lazy-context-menu-panel
        @class([
            'lazy-context-menu-panel lazy-surface fixed z-60 hidden overflow-hidden rounded-xl bg-card p-1 text-primary',
            $width,
        ])
    >
        <div data-lazy-scroll class="{{ $maxHeight !== 'none' ? $maxHeight . ' overflow-y-auto' : '' }}">
            @if ($resolvedItems !== [])
                <x-lazy::context-menu.items :items="$resolvedItems" />
            @endif
            @isset($menu)
                {{ $menu }}
            @elseif (! isset($trigger))
                {{ $slot }}
            @elseif ($slot->isNotEmpty())
                {{ $slot }}
            @endif
        </div>
    </div>
</div>
