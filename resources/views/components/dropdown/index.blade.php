@props([
    'id' => null,
    'position' => 'bottom-start',
    'width' => 'w-48',
    'maxHeight' => 'max-h-[calc(100vh-2rem)]',
    'offset' => 6,
    'items' => [],
])

@php
    $dropdownId = $id ?? $attributes->get('id') ?? uniqid('lazy-dropdown-');
    $matchTrigger = $width === 'trigger';
    $resolvedItems = is_string($items) ? json_decode($items, true) : $items;
    $resolvedItems = is_array($resolvedItems) ? $resolvedItems : [];
@endphp

<div
    id="{{ $dropdownId }}"
    data-lazy-dropdown
    data-position="{{ $position }}"
    data-offset="{{ $offset }}"
    @if ($matchTrigger) data-match-trigger @endif
    {{ $attributes->only('class')->class(['relative inline-block']) }}
>
    <div
        data-lazy-dropdown-trigger
        aria-haspopup="menu"
        aria-expanded="false"
        aria-controls="{{ $dropdownId }}-menu"
        class="inline-flex"
    >
        @isset($trigger)
            {{ $trigger }}
        @else
            <button
                type="button"
                aria-label="Actions"
                class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-secondary transition-colors hover:bg-elevated hover:text-primary"
            >
                <svg class="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <circle cx="5" cy="12" r="2" />
                    <circle cx="12" cy="12" r="2" />
                    <circle cx="19" cy="12" r="2" />
                </svg>
            </button>
        @endisset
    </div>

    <div
        id="{{ $dropdownId }}-menu"
        role="menu"
        data-lazy-dropdown-panel
        @class([
            'lazy-dropdown-panel lazy-surface fixed z-60 hidden overflow-hidden rounded-xl bg-card p-1 text-primary',
            $width => ! $matchTrigger,
        ])
    >
        <div data-lazy-scroll class="{{ $maxHeight !== 'none' ? $maxHeight . ' overflow-y-auto' : '' }}">
            @if ($resolvedItems !== [])
                <x-lazy::dropdown.items :items="$resolvedItems" />
            @endif
            {{ $slot }}
        </div>
    </div>
</div>
