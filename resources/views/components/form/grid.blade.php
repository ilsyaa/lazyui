@props([
    'cols' => 2,
    'gap' => 'md',
])

@php
    $colsClass = match ((int) $cols) {
        1 => 'grid-cols-1',
        3 => 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
        4 => 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
        default => 'grid-cols-1 sm:grid-cols-2',
    };

    $gapClass = match ($gap) {
        'sm' => 'gap-3',
        'lg' => 'gap-6',
        default => 'gap-4',
    };
@endphp

<div {{ $attributes->class(['grid', $colsClass, $gapClass]) }}>
    {{ $slot }}
</div>
