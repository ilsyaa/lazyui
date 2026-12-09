@props([
    'cols' => 4,
    'gap' => 'md',
])

@php
    $colsClass = match ((int) $cols) {
        1 => 'grid-cols-1',
        2 => 'grid-cols-1 sm:grid-cols-2',
        3 => 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        default => 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
    };

    $gapClass = match ($gap) {
        'sm' => 'gap-3',
        'lg' => 'gap-6',
        default => 'gap-4',
    };
@endphp

<div {{ $attributes->class(['grid w-full', $colsClass, $gapClass]) }}>
    {{ $slot }}
</div>
