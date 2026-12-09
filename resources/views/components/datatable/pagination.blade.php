@props([
    'for' => null,
])

<nav
    data-dt-pagination
    @if ($for) data-dt-for="{{ $for }}" @endif
    aria-label="Pagination"
    {{ $attributes->class(['dt-paging inline-flex items-center gap-1']) }}
></nav>
