@props([
    'variant' => 'primary',
    'size' => 'md',
    'shape' => 'default',
    'type' => 'button',
    'href' => null,
    'square' => false,
    'loading' => false,
    'disabled' => false,
])

@php
    $isDisabled = $disabled || $loading;

    $variantClass = match ($variant) {
        'secondary' => 'bg-elevated text-primary hover:bg-elevated/80',
        'outline' => 'border border-strong bg-transparent text-primary hover:bg-elevated/60',
        'ghost' => 'bg-transparent text-secondary hover:bg-elevated/70 hover:text-primary',
        'danger' => 'bg-danger text-white hover:opacity-90',
        'success' => 'bg-success text-white hover:opacity-90',
        'warning' => 'bg-warning text-white hover:opacity-90',
        default => 'bg-accent text-accent-foreground hover:opacity-90',
    };

    $sizeClass = $square
        ? match ($size) {
            'xs' => 'size-7 text-xs',
            'sm' => 'size-8 text-xs',
            'lg' => 'size-10 text-sm',
            default => 'size-9 text-sm',
        }
        : match ($size) {
            'xs' => 'h-7 gap-1.5 px-2.5 text-xs',
            'sm' => 'h-8 gap-1.5 px-3 text-xs',
            'lg' => 'h-10 gap-2 px-5 text-sm',
            default => 'h-9 gap-2 px-4 text-sm',
        };

    $shapeClass = match ($shape) {
        'pill' => 'rounded-full',
        default => $size === 'xs' ? 'rounded-md' : 'rounded-lg',
    };

    $iconSizeClass = match ($size) {
        'xs', 'sm' => 'size-3.5',
        default => 'size-4',
    };

    $classes = [
        'inline-flex shrink-0 cursor-pointer items-center justify-center font-medium whitespace-nowrap select-none transition-[color,background-color,border-color,opacity,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
        $variantClass,
        $sizeClass,
        $shapeClass,
    ];
@endphp

@if ($href)
    <a
        href="{{ $href }}"
        @if ($isDisabled) aria-disabled="true" tabindex="-1" @endif
        @if ($loading) aria-busy="true" @endif
        {{ $attributes->class($classes) }}
    >
        @if ($loading)
            <svg class="{{ $iconSizeClass }} shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M12 3a9 9 0 1 0 9 9" />
            </svg>
        @elseif (isset($icon))
            <span class="{{ $iconSizeClass }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
        @endif

        @if ($slot->isNotEmpty())
            <span>{{ $slot }}</span>
        @endif

        @isset($iconTrailing)
            <span class="{{ $iconSizeClass }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $iconTrailing }}</span>
        @endisset
    </a>
@else
    <button
        type="{{ $type }}"
        @disabled($isDisabled)
        @if ($loading) aria-busy="true" @endif
        {{ $attributes->class($classes) }}
    >
        @if ($loading)
            <svg class="{{ $iconSizeClass }} shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M12 3a9 9 0 1 0 9 9" />
            </svg>
        @elseif (isset($icon))
            <span class="{{ $iconSizeClass }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
        @endif

        @if ($slot->isNotEmpty())
            <span>{{ $slot }}</span>
        @endif

        @isset($iconTrailing)
            <span class="{{ $iconSizeClass }} inline-flex shrink-0 items-center justify-center [&>svg]:size-full">{{ $iconTrailing }}</span>
        @endisset
    </button>
@endif
