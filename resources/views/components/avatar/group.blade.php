@props([
    'size' => 'md',
    'remainder' => null,
])

@php
    $overlapClass = match ($size) {
        'xs' => '-space-x-1.5',
        'sm' => '-space-x-2',
        'lg' => '-space-x-3',
        'xl' => '-space-x-4',
        default => '-space-x-2.5',
    };

    $counterSize = match ($size) {
        'xs' => 'size-6 text-[10px]',
        'sm' => 'size-8 text-xs',
        'lg' => 'size-12 text-sm',
        'xl' => 'size-16 text-base',
        default => 'size-10 text-xs',
    };
@endphp

<div {{ $attributes->class(['inline-flex items-center *:ring-2 *:ring-card', $overlapClass]) }}>
    {{ $slot }}

    @if ($remainder !== null && $remainder !== '' && (int) $remainder > 0)
        <span class="relative inline-flex shrink-0 items-center justify-center rounded-full bg-elevated font-mono font-semibold text-secondary ring-2 ring-card select-none {{ $counterSize }}">
            +{{ $remainder }}
        </span>
    @endif
</div>
