@props([
    'id' => null,
    'variant' => 'default',
    'multiple' => false,
    'iconType' => 'chevron',
    'iconPosition' => 'right',
])

@php
    $accordionId = $id ?? $attributes->get('id') ?? uniqid('lazy-accordion-');

    $containerClass = match ($variant) {
        'separated' => 'flex w-full flex-col gap-2.5',
        'ghost' => 'w-full divide-y divide-subtle/60',
        default => 'lazy-surface w-full divide-y divide-subtle/60 overflow-hidden rounded-2xl bg-card',
    };
@endphp

<div
    id="{{ $accordionId }}"
    data-lazy-accordion
    data-variant="{{ $variant }}"
    data-icon-type="{{ $iconType }}"
    data-icon-position="{{ $iconPosition }}"
    @if ($multiple) data-multiple @endif
    {{ $attributes->class([$containerClass]) }}
>
    {{ $slot }}
</div>
