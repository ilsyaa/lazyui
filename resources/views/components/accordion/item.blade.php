@aware([
    'variant' => 'default',
    'iconType' => 'chevron',
    'iconPosition' => 'right',
])

@props([
    'id' => null,
    'title' => null,
    'description' => null,
    'open' => false,
    'disabled' => false,
])

@php
    $itemId = $id ?? $attributes->get('id') ?? uniqid('lazy-acc-item-');
    $isSeparated = $variant === 'separated';
    $isGhost = $variant === 'ghost';
    $isLeftIcon = $iconPosition === 'left';
    $isPlus = $iconType === 'plus';

    $itemClass = $isSeparated
        ? 'lazy-surface overflow-hidden rounded-xl bg-card'
        : '';

    $triggerPad = $isGhost ? 'py-3.5 px-1' : 'px-5 py-3.5';
    $bodyPad = $isGhost ? 'pt-1 pb-4 px-1' : 'px-5 pt-2 pb-4';
@endphp

<div
    id="{{ $itemId }}"
    data-lazy-accordion-item
    @if ($open) data-open="true" @endif
    @if ($disabled) data-disabled @endif
    {{ $attributes->class(['lazy-accordion-item', $itemClass]) }}
>
    <button
        type="button"
        id="{{ $itemId }}-trigger"
        data-lazy-accordion-trigger
        aria-expanded="{{ $open ? 'true' : 'false' }}"
        aria-controls="{{ $itemId }}-panel"
        @disabled($disabled)
        @if ($disabled) aria-disabled="true" @endif
        @class([
            'lazy-accordion-trigger group flex w-full items-center justify-between gap-3 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent',
            $triggerPad,
            'cursor-not-allowed opacity-45' => $disabled,
            'cursor-pointer hover:bg-elevated/35' => ! $disabled && ! $isGhost,
            'cursor-pointer' => ! $disabled && $isGhost,
        ])
    >
        @if ($isLeftIcon)
            <span class="lazy-accordion-indicator inline-flex size-4 shrink-0 items-center justify-center text-muted transition-transform duration-200" aria-hidden="true">
                @if ($isPlus)
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                        <path d="M5 12h14" />
                        <path class="lazy-accordion-plus-v transition-[opacity,transform] duration-200" d="M12 5v14" />
                    </svg>
                @else
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                @endif
            </span>
        @endif

        <div class="flex min-w-0 flex-1 items-center gap-3">
            @isset($icon)
                <span class="inline-flex size-4 shrink-0 items-center justify-center text-muted [&>svg]:size-full">
                    {{ $icon }}
                </span>
            @endisset

            @isset($heading)
                <div class="min-w-0 flex-1">{{ $heading }}</div>
            @else
                <div class="min-w-0 flex-1">
                    @if ($title)
                        <span class="block text-sm font-medium text-primary">{{ $title }}</span>
                    @endif
                    @if ($description)
                        <span class="mt-0.5 block text-xs leading-relaxed text-secondary">{{ $description }}</span>
                    @endif
                </div>
            @endisset
        </div>

        @if (! $isLeftIcon)
            <span class="lazy-accordion-indicator inline-flex size-4 shrink-0 items-center justify-center text-muted transition-transform duration-200" aria-hidden="true">
                @if ($isPlus)
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
                        <path d="M5 12h14" />
                        <path class="lazy-accordion-plus-v transition-[opacity,transform] duration-200" d="M12 5v14" />
                    </svg>
                @else
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                @endif
            </span>
        @endif
    </button>

    <div
        id="{{ $itemId }}-panel"
        role="region"
        aria-labelledby="{{ $itemId }}-trigger"
        data-lazy-accordion-panel
        @if (! $open) inert @endif
        class="lazy-accordion-panel"
    >
        <div class="lazy-accordion-panel-inner">
            <div data-lazy-accordion-content class="text-sm leading-relaxed text-secondary {{ $bodyPad }}">
                {{ $slot }}
            </div>
        </div>
    </div>
</div>
