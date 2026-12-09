@props([
    'id' => null,
    'label' => null,
    'value' => null,
    'delta' => null,
    'trend' => null,
    'description' => null,
    'href' => null,
    'navigate' => false,
    'variant' => 'default',
    'size' => 'md',
    'animate' => true,
    'countUp' => true,
])

@php
    $statId = $id ?? $attributes->get('id');

    $resolvedTrend = $trend;
    if ($resolvedTrend === null && filled($delta)) {
        $trimmedDelta = trim((string) $delta);
        if (str_starts_with($trimmedDelta, '+')) {
            $resolvedTrend = 'up';
        } elseif (str_starts_with($trimmedDelta, '-')) {
            $resolvedTrend = 'down';
        } else {
            $resolvedTrend = 'neutral';
        }
    }

    $trendClass = match ($resolvedTrend) {
        'up' => 'bg-success/12 text-success',
        'down' => 'bg-danger/12 text-danger',
        default => 'bg-elevated text-secondary',
    };

    $iconBadgeClass = match ($variant) {
        'info' => 'bg-info/12 text-info ring-1 ring-info/25',
        'success' => 'bg-success/12 text-success ring-1 ring-success/25',
        'warning' => 'bg-warning/12 text-warning ring-1 ring-warning/25',
        'danger' => 'bg-danger/12 text-danger ring-1 ring-danger/25',
        default => 'bg-elevated text-secondary ring-1 ring-subtle',
    };

    $sizeConfig = match ($size) {
        'sm' => ['pad' => 'p-4', 'val' => 'text-xl'],
        'lg' => ['pad' => 'p-6', 'val' => 'text-3xl'],
        default => ['pad' => 'p-5', 'val' => 'text-2xl'],
    };

    $tag = filled($href) ? 'a' : 'div';
@endphp

<{{ $tag }}
    @if ($statId) id="{{ $statId }}" @endif
    @if (filled($href))
        href="{{ $href }}"
        @if ($navigate) wire:navigate @endif
    @endif
    data-lazy-stat
    data-animate="{{ $animate ? 'true' : 'false' }}"
    data-count-up="{{ $countUp ? 'true' : 'false' }}"
    {{ $attributes->except(['id'])->class([
        'group/stat lazy-surface relative block overflow-hidden rounded-2xl bg-card text-primary transition-[transform,background-color] duration-200 ease-out',
        $sizeConfig['pad'],
        'hover:-translate-y-0.5 hover:bg-elevated/45' => filled($href),
    ]) }}
>
    <span data-lazy-stat-pulse aria-hidden="true" class="pointer-events-none absolute inset-x-0 top-0 h-0.5 origin-left opacity-0"></span>
    <div class="flex items-start justify-between gap-3">
        <div class="min-w-0 flex-1">
            @if ($label)
                <p data-lazy-stat-label class="truncate text-xs font-medium text-secondary">{{ $label }}</p>
            @endif

            @if ($value !== null)
                <p data-lazy-stat-value class="mt-2 font-semibold tracking-tight text-primary tabular-nums {{ $sizeConfig['val'] }}">
                    {{ $value }}
                </p>
            @endif
        </div>

        @isset($icon)
            <span data-lazy-stat-icon class="inline-flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 ease-out group-hover/stat:scale-105 [&>svg]:size-4 {{ $iconBadgeClass }}" aria-hidden="true">
                {{ $icon }}
            </span>
        @endisset
    </div>

    @if (filled($delta) || filled($description))
        <div data-lazy-stat-meta class="mt-3 flex flex-wrap items-center gap-2">
            @if (filled($delta))
                <span data-lazy-stat-delta data-trend="{{ $resolvedTrend ?? 'neutral' }}" class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums {{ $trendClass }}">
                    @if ($resolvedTrend === 'up')
                        <svg data-lazy-stat-arrow class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m7 17 10-10" />
                            <path d="M7 7h10v10" />
                        </svg>
                    @elseif ($resolvedTrend === 'down')
                        <svg data-lazy-stat-arrow class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m7 7 10 10" />
                            <path d="M17 7v10H7" />
                        </svg>
                    @endif
                    <span data-lazy-stat-delta-text>{{ $delta }}</span>
                </span>
            @endif

            @if (filled($description))
                <span data-lazy-stat-desc class="text-xs text-muted">{{ $description }}</span>
            @endif
        </div>
    @endif

    @if ($slot->isNotEmpty())
        <div class="mt-3">
            {{ $slot }}
        </div>
    @endif

    @isset($footer)
        <div class="mt-4 border-t border-subtle/70 pt-3 text-xs text-secondary">
            {{ $footer }}
        </div>
    @endisset
</{{ $tag }}>
