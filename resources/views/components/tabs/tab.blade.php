@aware([
    'variant' => 'pill',
    'size' => 'md',
    'default' => null,
])

@props([
    'name',
    'badge' => null,
    'href' => null,
    'navigate' => false,
    'active' => false,
    'disabled' => false,
])

@php
    $isSelected = $active || ($default !== null && $default === $name);
    $isVertical = $variant === 'vertical';
    $isUnderline = $variant === 'underline';

    $sizeClass = match ($size) {
        'sm' => $isUnderline ? 'h-8 px-2.5 text-xs' : 'h-7 px-2.5 text-xs',
        'lg' => $isUnderline ? 'h-11 px-4 text-sm' : 'h-9 px-3.5 text-sm',
        default => $isUnderline ? 'h-9 px-3 text-sm' : 'h-8 px-3 text-xs',
    };

    $baseClasses = [
        'lazy-tabs-tab relative z-10 inline-flex shrink-0 items-center gap-2 font-medium whitespace-nowrap select-none transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        'w-full justify-start rounded-lg px-3 py-2 text-sm' => $isVertical,
        'rounded-lg' => ! $isVertical && ! $isUnderline,
        $sizeClass => ! $isVertical,
        'cursor-not-allowed opacity-45 text-muted' => $disabled,
        'cursor-pointer text-primary' => ! $disabled && $isSelected,
        'cursor-pointer text-secondary hover:text-primary' => ! $disabled && ! $isSelected,
    ];
@endphp

@if ($href && ! $disabled)
    <a
        href="{{ $href }}"
        @if ($navigate) wire:navigate @endif
        role="tab"
        data-lazy-tab="{{ $name }}"
        data-lazy-tab-link
        aria-selected="{{ $isSelected ? 'true' : 'false' }}"
        @if ($isSelected) data-active="true" @endif
        {{ $attributes->class($baseClasses) }}
    >
        @isset($icon)
            <span class="inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
        @endisset

        <span>{{ $slot }}</span>

        @if ($badge !== null)
            <span class="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-elevated px-1.5 text-[11px] font-medium text-secondary">
                {{ $badge }}
            </span>
        @endif
    </a>
@else
    <button
        type="button"
        role="tab"
        data-lazy-tab="{{ $name }}"
        aria-selected="{{ $isSelected ? 'true' : 'false' }}"
        tabindex="{{ $isSelected ? '0' : '-1' }}"
        @if ($isSelected) data-active="true" @endif
        @disabled($disabled)
        @if ($disabled) aria-disabled="true" @endif
        {{ $attributes->class($baseClasses) }}
    >
        @isset($icon)
            <span class="inline-flex size-4 shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
        @endisset

        <span>{{ $slot }}</span>

        @if ($badge !== null)
            <span class="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-elevated px-1.5 text-[11px] font-medium text-secondary">
                {{ $badge }}
            </span>
        @endif
    </button>
@endif
