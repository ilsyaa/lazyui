@props([
    'align' => 'start',
    'nowrap' => false,
    'muted' => false,
])

@php
    $alignClass = match ($align) {
        'center' => 'text-center',
        'end', 'right' => 'text-right',
        default => 'text-left',
    };
@endphp

<td
    {{ $attributes->class([
        'lazy-table-td',
        $alignClass,
        'whitespace-nowrap' => $nowrap,
        'text-secondary' => $muted,
    ]) }}
>
    {{ $slot }}
</td>
