@props([
    'for' => null,
])

<div
    data-dt-info
    @if ($for) data-dt-for="{{ $for }}" @endif
    aria-live="polite"
    {{ $attributes->class(['dt-info text-xs tabular-nums text-muted']) }}
></div>
