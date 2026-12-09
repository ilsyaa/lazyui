@props([
    'align' => 'end',
    'divided' => false,
])

@php
    $alignClass = match ($align) {
        'start' => 'justify-start',
        'center' => 'justify-center',
        'between' => 'justify-between',
        default => 'justify-end',
    };
@endphp

<div {{ $attributes->class([
    'flex flex-wrap items-center gap-2.5',
    $alignClass,
    'border-t border-subtle pt-4' => $divided,
]) }}>
    {{ $slot }}
</div>
