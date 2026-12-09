@props([
    'title' => null,
    'description' => null,
    'time' => null,
    'variant' => 'default',
    'active' => false,
])

@aware([
    'compact' => false,
    'line' => 'solid',
])

@php
    $dotClass = match ($variant) {
        'info' => 'bg-info ring-info/20',
        'success' => 'bg-success ring-success/20',
        'warning' => 'bg-warning ring-warning/20',
        'danger' => 'bg-danger ring-danger/20',
        default => $active ? 'bg-accent ring-accent/25' : 'bg-muted/70 ring-subtle',
    };

    $iconWrapClass = match ($variant) {
        'info' => 'bg-info/12 text-info ring-info/25',
        'success' => 'bg-success/12 text-success ring-success/25',
        'warning' => 'bg-warning/12 text-warning ring-warning/25',
        'danger' => 'bg-danger/12 text-danger ring-danger/25',
        default => $active
            ? 'bg-accent/12 text-accent ring-accent/30'
            : 'bg-elevated text-secondary ring-subtle',
    };

    $lineBorderClass = $line === 'dashed' ? 'border-l border-dashed border-subtle' : 'border-l border-subtle';
    $spacingClass = $compact ? 'pb-4 group-last/timeline-item:pb-0' : 'pb-7 group-last/timeline-item:pb-0';
@endphp

<li data-timeline-item {{ $attributes->class(['group/timeline-item relative flex gap-3.5']) }}>
    {{-- Marker & Vertical Connector --}}
    <div class="relative flex w-7 shrink-0 flex-col items-center">
        @isset($icon)
            <span data-timeline-marker class="relative z-10 inline-flex size-7 items-center justify-center rounded-full ring-1 [&>svg]:size-3.5 {{ $iconWrapClass }}">
                {{ $icon }}
            </span>
        @else
            <span data-timeline-marker class="relative z-10 mt-1.5 inline-flex size-2.5 rounded-full ring-4 {{ $dotClass }}"></span>
        @endisset

        <span
            data-timeline-line
            aria-hidden="true"
            class="mt-1.5 w-px flex-1 origin-top group-last/timeline-item:hidden {{ $lineBorderClass }}"
        ></span>
    </div>

    {{-- Content --}}
    <div data-timeline-content class="min-w-0 flex-1 pt-0.5 {{ $spacingClass }}">
        @if ($title || $time || isset($meta))
            <div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <div class="flex min-w-0 flex-wrap items-center gap-2">
                    @if ($title)
                        <p class="text-sm font-medium text-primary">{{ $title }}</p>
                    @endif
                    @isset($meta)
                        {{ $meta }}
                    @endisset
                </div>

                @if ($time)
                    <time class="shrink-0 font-mono text-[11px] text-muted tabular-nums">{{ $time }}</time>
                @endif
            </div>
        @endif

        @if ($description)
            <p class="mt-1 text-xs leading-relaxed text-secondary">{{ $description }}</p>
        @endif

        @if ($slot->isNotEmpty())
            <div class="mt-2.5">
                {{ $slot }}
            </div>
        @endif
    </div>
</li>
