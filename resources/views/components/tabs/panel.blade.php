@aware([
    'default' => null,
    'variant' => 'pill',
])

@props([
    'name',
])

@php
    $isActive = $default !== null && $default === $name;
    $isVertical = $variant === 'vertical';
@endphp

<div
    role="tabpanel"
    data-lazy-tabs-panel="{{ $name }}"
    tabindex="0"
    @class([
        'lazy-tabs-panel focus:outline-none',
        'min-w-0 flex-1' => $isVertical,
        'mt-4' => ! $isVertical,
        'hidden' => $default !== null && ! $isActive,
    ])
>
    {{ $slot }}
</div>
