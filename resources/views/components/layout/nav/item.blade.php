@props([
    'href' => '#',
    'active' => false,
    'badge' => null,
    'dot' => null,
    'disabled' => false,
    'navigate' => false,
])

@php
    $dotClass = match ($dot) {
        true, 'accent' => 'bg-accent',
        'primary' => 'bg-primary',
        'success' => 'bg-success',
        'warning' => 'bg-warning',
        'danger' => 'bg-danger',
        'info' => 'bg-info',
        'chart-1' => 'bg-chart-1',
        'chart-2' => 'bg-chart-2',
        'chart-3' => 'bg-chart-3',
        'chart-4' => 'bg-chart-4',
        'chart-5' => 'bg-chart-5',
        default => is_string($dot) && $dot !== '' ? $dot : null,
    };
@endphp

<a
    data-lazy-nav-item
    title="{{ trim(strip_tags($slot)) }}"
    @if (! $disabled) href="{{ $href }}" @else aria-disabled="true" tabindex="-1" @endif
    @if ($navigate && ! $disabled) wire:navigate @endif
    @if ($active && ! $disabled) aria-current="page" @endif
    {{ $attributes->class([
        'flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors',
        'pointer-events-none opacity-55 select-none text-muted' => $disabled,
        'bg-elevated text-primary' => $active && ! $disabled,
        'text-secondary hover:bg-elevated/60 hover:text-primary' => ! $active && ! $disabled,
    ]) }}
>
    <span class="flex min-w-0 items-center gap-2.5">
        @isset($icon)
            <span data-lazy-nav-icon @class(['inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-full', 'text-primary' => $active, 'text-secondary' => ! $active])>
                {{ $icon }}
            </span>
        @elseif ($dotClass)
            <span class="inline-flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
                <span class="size-2 rounded-full {{ $dotClass }}"></span>
            </span>
        @endisset

        <span data-lazy-nav-label class="truncate">{{ $slot }}</span>
    </span>

    @if ($badge !== null || (isset($icon) && $dotClass))
        <span data-lazy-nav-badge class="flex shrink-0 items-center gap-1.5">
            @if (isset($icon) && $dotClass)
                <span data-lazy-nav-dot-trailing class="size-2 rounded-full {{ $dotClass }}" aria-hidden="true"></span>
            @endif

            @if ($badge !== null)
                <span class="rounded-md bg-elevated px-1.5 py-0.5 text-xs font-medium text-secondary">
                    {{ $badge }}
                </span>
            @endif
        </span>
    @endif
</a>
