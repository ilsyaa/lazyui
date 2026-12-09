@props([
    'src' => null,
    'alt' => null,
    'name' => null,
    'initials' => null,
    'size' => 'md',
    'shape' => 'circle',
    'variant' => 'default',
    'status' => null,
    'href' => null,
    'navigate' => false,
    'ring' => false,
])

@aware([
    'size' => 'md',
])

@php
    $resolvedInitials = $initials;
    if ($resolvedInitials === null && filled($name)) {
        $parts = preg_split('/\s+/', trim((string) $name)) ?: [];
        if (count($parts) >= 2) {
            $resolvedInitials = mb_strtoupper(mb_substr($parts[0], 0, 1) . mb_substr(end($parts), 0, 1));
        } elseif (count($parts) === 1 && $parts[0] !== '') {
            $resolvedInitials = mb_strtoupper(mb_substr($parts[0], 0, 2));
        }
    }

    $sizeConfig = match ($size) {
        'xs' => ['box' => 'size-6 text-[10px]', 'dot' => 'size-1.5', 'icon' => 'size-3', 'radius' => 'rounded-md'],
        'sm' => ['box' => 'size-8 text-xs', 'dot' => 'size-2', 'icon' => 'size-4', 'radius' => 'rounded-lg'],
        'lg' => ['box' => 'size-12 text-sm', 'dot' => 'size-2.5', 'icon' => 'size-5', 'radius' => 'rounded-xl'],
        'xl' => ['box' => 'size-16 text-base', 'dot' => 'size-3', 'icon' => 'size-6', 'radius' => 'rounded-2xl'],
        default => ['box' => 'size-10 text-xs', 'dot' => 'size-2.5', 'icon' => 'size-4.5', 'radius' => 'rounded-xl'],
    };

    $shapeClass = $shape === 'square' ? $sizeConfig['radius'] : 'rounded-full';

    $toneClass = match ($variant) {
        'accent' => 'bg-accent/15 text-accent',
        'info' => 'bg-info/15 text-info',
        'success' => 'bg-success/15 text-success',
        'warning' => 'bg-warning/15 text-warning',
        'danger' => 'bg-danger/15 text-danger',
        default => 'bg-elevated text-secondary',
    };

    $statusClass = match ($status) {
        'online' => 'bg-success',
        'busy' => 'bg-danger',
        'away' => 'bg-warning',
        'offline' => 'bg-muted',
        default => null,
    };

    $tag = filled($href) ? 'a' : 'span';
    $label = $alt ?? $name ?? 'Avatar';
@endphp

<{{ $tag }}
    @if (filled($href))
        href="{{ $href }}"
        @if ($navigate) wire:navigate @endif
    @endif
    {{ $attributes->class([
        'relative inline-flex shrink-0 items-center justify-center font-semibold select-none',
        $sizeConfig['box'],
        $shapeClass,
        $toneClass,
        'ring-2 ring-card' => $ring,
        'transition-transform duration-150 hover:scale-105' => filled($href),
    ]) }}
>
    <span class="relative flex size-full items-center justify-center overflow-hidden {{ $shapeClass }}">
        @if (filled($src))
            <img
                src="{{ $src }}"
                alt="{{ $label }}"
                loading="lazy"
                onerror="this.hidden=true; this.nextElementSibling?.removeAttribute('hidden');"
                class="size-full object-cover"
            />
        @endif

        <span
            @if (filled($src)) hidden @endif
            class="flex size-full items-center justify-center leading-none"
        >
            @if ($slot->isNotEmpty())
                <span class="inline-flex items-center justify-center [&>svg]:{{ $sizeConfig['icon'] }}">
                    {{ $slot }}
                </span>
            @elseif (filled($resolvedInitials))
                {{ $resolvedInitials }}
            @else
                <svg class="{{ $sizeConfig['icon'] }} text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                </svg>
            @endif
        </span>
    </span>

    @isset($badge)
        <span class="absolute -right-0.5 -bottom-0.5 flex items-center justify-center">
            {{ $badge }}
        </span>
    @elseif ($statusClass)
        <span
            aria-label="{{ ucfirst((string) $status) }}"
            class="absolute right-0 bottom-0 block rounded-full ring-2 ring-card {{ $sizeConfig['dot'] }} {{ $statusClass }}"
        ></span>
    @endisset
</{{ $tag }}>
