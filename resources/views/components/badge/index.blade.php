@props([
    'variant' => 'default',
    'appearance' => 'soft',
    'size' => 'md',
    'shape' => 'pill',
    'dot' => false,
    'pulse' => false,
    'avatar' => null,
    'href' => null,
    'navigate' => false,
    'removable' => false,
])

@php
    $sizeConfig = match ($size) {
        'xs' => ['box' => 'h-5 gap-1 px-1.5 text-[11px]', 'icon' => 'size-3', 'dot' => 'size-1.5', 'avatar' => 'size-3.5 -ml-0.5'],
        'sm' => ['box' => 'h-5.5 gap-1.5 px-2 text-xs', 'icon' => 'size-3', 'dot' => 'size-1.5', 'avatar' => 'size-4 -ml-0.5'],
        'lg' => ['box' => 'h-7 gap-2 px-3 text-xs', 'icon' => 'size-3.5', 'dot' => 'size-2', 'avatar' => 'size-5 -ml-1'],
        default => ['box' => 'h-6 gap-1.5 px-2.5 text-xs', 'icon' => 'size-3.5', 'dot' => 'size-1.5', 'avatar' => 'size-4 -ml-1'],
    };

    $shapeClass = match ($shape) {
        'rounded', 'square' => 'rounded-md',
        default => 'rounded-full',
    };

    $colorClass = match ($appearance) {
        'solid' => match ($variant) {
            'accent', 'primary' => 'bg-accent text-accent-foreground',
            'success' => 'bg-success text-white',
            'warning' => 'bg-warning text-white',
            'danger' => 'bg-danger text-white',
            'info' => 'bg-info text-white',
            default => 'bg-elevated text-primary ring-1 ring-inset ring-subtle',
        },
        'outline' => match ($variant) {
            'accent', 'primary' => 'ring-1 ring-inset ring-accent/45 bg-transparent text-primary',
            'success' => 'ring-1 ring-inset ring-success/40 bg-transparent text-success',
            'warning' => 'ring-1 ring-inset ring-warning/40 bg-transparent text-warning',
            'danger' => 'ring-1 ring-inset ring-danger/40 bg-transparent text-danger',
            'info' => 'ring-1 ring-inset ring-info/40 bg-transparent text-info',
            default => 'ring-1 ring-inset ring-strong/80 bg-transparent text-secondary',
        },
        default => match ($variant) {
            'accent', 'primary' => 'bg-accent/15 text-primary',
            'success' => 'bg-success/18 text-success',
            'warning' => 'bg-warning/18 text-warning',
            'danger' => 'bg-danger/18 text-danger',
            'info' => 'bg-info/18 text-info',
            default => 'bg-elevated text-secondary',
        },
    };

    $dotColorClass = match ($variant) {
        'accent', 'primary' => $appearance === 'solid' ? 'bg-accent-foreground' : 'bg-accent',
        'success' => $appearance === 'solid' ? 'bg-white' : 'bg-success',
        'warning' => $appearance === 'solid' ? 'bg-white' : 'bg-warning',
        'danger' => $appearance === 'solid' ? 'bg-white' : 'bg-danger',
        'info' => $appearance === 'solid' ? 'bg-white' : 'bg-info',
        default => 'bg-muted',
    };

    $classes = [
        'lazy-badge inline-flex shrink-0 items-center font-medium whitespace-nowrap select-none',
        $sizeConfig['box'],
        $shapeClass,
        $colorClass,
        'transition-[opacity,background-color] duration-150 hover:opacity-85' => (bool) $href,
    ];
@endphp

@if ($href)
    <a
        href="{{ $href }}"
        @if ($navigate) wire:navigate @endif
        data-lazy-badge
        {{ $attributes->class($classes) }}
    >
        @if ($avatar)
            <img src="{{ $avatar }}" alt="" class="{{ $sizeConfig['avatar'] }} shrink-0 rounded-full object-cover">
        @elseif ($dot)
            <span class="relative inline-flex {{ $sizeConfig['dot'] }} shrink-0 items-center justify-center" aria-hidden="true">
                @if ($pulse)
                    <span class="absolute inline-flex size-full animate-ping rounded-full {{ $dotColorClass }} opacity-75"></span>
                @endif
                <span class="relative inline-flex {{ $sizeConfig['dot'] }} rounded-full {{ $dotColorClass }}"></span>
            </span>
        @elseif (isset($icon))
            <span class="{{ $sizeConfig['icon'] }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
        @endif

        <span>{{ $slot }}</span>

        @isset($iconTrailing)
            <span class="{{ $sizeConfig['icon'] }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $iconTrailing }}</span>
        @endisset
    </a>
@else
    <span
        data-lazy-badge
        {{ $attributes->class($classes) }}
    >
        @if ($avatar)
            <img src="{{ $avatar }}" alt="" class="{{ $sizeConfig['avatar'] }} shrink-0 rounded-full object-cover">
        @elseif ($dot)
            <span class="relative inline-flex {{ $sizeConfig['dot'] }} shrink-0 items-center justify-center" aria-hidden="true">
                @if ($pulse)
                    <span class="absolute inline-flex size-full animate-ping rounded-full {{ $dotColorClass }} opacity-75"></span>
                @endif
                <span class="relative inline-flex {{ $sizeConfig['dot'] }} rounded-full {{ $dotColorClass }}"></span>
            </span>
        @elseif (isset($icon))
            <span class="{{ $sizeConfig['icon'] }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
        @endif

        <span>{{ $slot }}</span>

        @isset($iconTrailing)
            <span class="{{ $sizeConfig['icon'] }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $iconTrailing }}</span>
        @endisset

        @if ($removable)
            <button
                type="button"
                data-lazy-badge-remove
                aria-label="Remove"
                class="-mr-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-65 transition-[opacity,background-color] hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/15"
            >
                <svg class="size-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                </svg>
            </button>
        @endif
    </span>
@endif
