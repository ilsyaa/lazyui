@props([
    'selected' => false,
    'clickable' => false,
])

<tr
    @if ($selected) data-selected="true" aria-selected="true" @endif
    {{ $attributes->class([
        'lazy-table-row transition-colors duration-100',
        'cursor-pointer' => $clickable,
    ]) }}
>
    {{ $slot }}
</tr>
