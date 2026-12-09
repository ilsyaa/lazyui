@props([
    'id' => null,
    'default' => null,
    'variant' => 'pill',
    'size' => 'md',
    'hash' => false,
    'persist' => null,
])

@php
    $tabsId = $id ?? $attributes->get('id') ?? uniqid('lazy-tabs-');
    $isVertical = $variant === 'vertical';
@endphp

<div
    id="{{ $tabsId }}"
    data-lazy-tabs
    data-variant="{{ $variant }}"
    data-size="{{ $size }}"
    @if ($default) data-default="{{ $default }}" @endif
    @if ($hash) data-hash @endif
    @if ($persist) data-persist="{{ $persist }}" @endif
    {{ $attributes->class([
        'lazy-tabs',
        'flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6' => $isVertical,
        'w-full' => ! $isVertical,
    ]) }}
>
    {{ $slot }}
</div>
