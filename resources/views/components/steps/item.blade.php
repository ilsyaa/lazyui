@props([
    'step' => null,
    'title' => null,
    'description' => null,
    'status' => 'auto',
    'href' => null,
    'navigate' => false,
])

@aware([
    'current' => 1,
    'orientation' => 'horizontal',
    'variant' => 'default',
    'linear' => true,
])

@php
    $stepNum = $step !== null ? (int) $step : null;
    $resolvedStatus = $status;
    if ($resolvedStatus === 'auto' && $stepNum !== null) {
        if ($stepNum < (int) $current) {
            $resolvedStatus = 'complete';
        } elseif ($stepNum === (int) $current) {
            $resolvedStatus = 'current';
        } else {
            $resolvedStatus = 'upcoming';
        }
    } elseif ($resolvedStatus === 'auto') {
        $resolvedStatus = 'upcoming';
    }

    $isVertical = $orientation === 'vertical';
    $isBar = $variant === 'bar';
    $isCards = $variant === 'cards';
    $isChevron = $variant === 'chevron';
    $isCentered = $variant === 'centered';
    $isIconBar = $variant === 'icon-bar';
    $isDetailed = $variant === 'detailed';
    $hasCustomIcon = isset($icon);
    $tag = filled($href) ? 'a' : 'button';
    $paddedNum = $stepNum !== null ? str_pad((string) $stepNum, 2, '0', STR_PAD_LEFT) : '';
    $statusText = match ($resolvedStatus) {
        'complete' => 'Completed',
        'current' => 'In Progress',
        'error' => 'Error',
        default => 'Pending',
    };
@endphp

<li
    data-lazy-steps-item
    @if ($stepNum !== null) data-step="{{ $stepNum }}" @endif
    data-status="{{ $resolvedStatus }}"
    data-explicit-status="{{ $status !== 'auto' ? $status : '' }}"
    {{ $attributes->class([
        'group/step relative flex',
        $isVertical ? 'gap-3.5' : 'flex-1',
        ! $isVertical && ! $isCards && ! $isChevron ? 'sm:flex-col' : '',
        $isChevron && ! $isVertical ? 'sm:[&:not(:first-child)]:-ml-3' : '',
    ]) }}
>
    @if ($isChevron)
        {{-- Variant 01: Interlocking Chevron Tiles --}}
        <{{ $tag }}
            @if (filled($href))
                href="{{ $href }}"
                @if ($navigate) wire:navigate @endif
            @else
                type="button"
                data-lazy-steps-trigger
            @endif
            data-step-chevron
            class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed sm:rounded-none sm:pr-6 sm:pl-7 sm:group-first/step:rounded-l-xl sm:group-first/step:pl-5 sm:group-last/step:rounded-r-xl sm:group-first/step:[clip-path:polygon(0_0,calc(100%-14px)_0,100%_50%,calc(100%-14px)_100%,0_100%)] sm:group-[&:not(:first-child):not(:last-child)]/step:[clip-path:polygon(0_0,calc(100%-14px)_0,100%_50%,calc(100%-14px)_100%,0_100%,14px_50%)] sm:group-last/step:[clip-path:polygon(0_0,100%_0,100%_100%,0_100%,14px_50%)] {{ match ($resolvedStatus) {
                'complete' => 'bg-primary text-canvas hover:opacity-90',
                'current' => 'bg-accent/18 text-accent',
                'error' => 'bg-danger/18 text-danger',
                default => 'bg-elevated/65 text-muted hover:bg-elevated',
            } }}"
        >
            <div class="min-w-0 flex-1">
                @if ($title)
                    <p data-step-title class="truncate text-xs font-semibold {{ match ($resolvedStatus) {
                        'complete' => 'text-canvas',
                        'current' => 'text-accent',
                        'error' => 'text-danger',
                        default => 'text-secondary',
                    } }}">{{ $title }}</p>
                @endif
                @if ($description)
                    <p data-step-desc class="mt-0.5 truncate text-[11px] {{ match ($resolvedStatus) {
                        'complete' => 'text-canvas/75',
                        'current' => 'text-accent/80',
                        'error' => 'text-danger/80',
                        default => 'text-muted',
                    } }}">{{ $description }}</p>
                @endif
            </div>
        </{{ $tag }}>
    @elseif ($isBar)
        {{-- Variant 02: Top Bar + Inline Status Dot --}}
        <{{ $tag }}
            @if (filled($href))
                href="{{ $href }}"
                @if ($navigate) wire:navigate @endif
            @else
                type="button"
                data-lazy-steps-trigger
            @endif
            class="group/trigger flex w-full flex-col gap-2 text-left focus:outline-none disabled:cursor-not-allowed"
        >
            <span
                data-step-bar
                class="h-1 w-full rounded-full transition-colors duration-200 {{ match ($resolvedStatus) {
                    'complete' => 'bg-primary/60',
                    'current' => 'bg-accent',
                    'error' => 'bg-danger',
                    default => 'bg-subtle',
                } }}"
            ></span>
            <div class="flex min-w-0 items-center gap-1.5">
                <span
                    data-step-bar-dot
                    class="inline-flex size-4 shrink-0 items-center justify-center rounded-full transition-colors duration-200 {{ match ($resolvedStatus) {
                        'complete' => 'bg-primary/70 text-canvas',
                        'current' => 'bg-accent text-accent-foreground',
                        'error' => 'bg-danger text-white',
                        default => 'border border-strong/60 bg-transparent',
                    } }}"
                >
                    <span data-step-check class="{{ $resolvedStatus === 'complete' ? '' : 'hidden' }}" aria-hidden="true">
                        <svg class="size-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                    </span>
                    <span data-step-current-dot class="size-1.5 rounded-full bg-current {{ $resolvedStatus === 'current' ? '' : 'hidden' }}" aria-hidden="true"></span>
                    <span data-step-error-icon class="{{ $resolvedStatus === 'error' ? '' : 'hidden' }}" aria-hidden="true">
                        <svg class="size-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                    </span>
                </span>
                @if ($title)
                    <span data-step-title class="truncate text-xs font-medium {{ $resolvedStatus === 'upcoming' ? 'text-muted' : 'text-primary' }}">{{ $title }}</span>
                @endif
            </div>
        </{{ $tag }}>
    @elseif ($isCentered)
        {{-- Variant 03: Centered Numbered Circles & Single Continuous Connectors --}}
        <div class="relative flex w-full items-center justify-center">
            <span
                data-step-connector
                aria-hidden="true"
                class="pointer-events-none absolute top-4.5 left-1/2 hidden h-0.5 w-full -translate-y-1/2 transition-colors duration-200 group-last/step:hidden sm:block {{ $resolvedStatus === 'complete' ? 'bg-accent' : 'bg-subtle' }}"
            ></span>

            <{{ $tag }}
                @if (filled($href))
                    href="{{ $href }}"
                    @if ($navigate) wire:navigate @endif
                @else
                    type="button"
                    data-lazy-steps-trigger
                @endif
                data-step-indicator
                class="relative z-10 inline-flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs font-semibold transition-all duration-200 focus:outline-none disabled:cursor-not-allowed {{ match ($resolvedStatus) {
                    'complete' => 'bg-accent text-accent-foreground',
                    'current' => 'bg-card text-accent ring-2 ring-accent ring-offset-2 ring-offset-card',
                    'error' => 'bg-danger/12 text-danger ring-2 ring-danger',
                    default => 'bg-card text-muted ring-1 ring-subtle',
                } }}"
            >
                <span data-step-check class="{{ $resolvedStatus === 'complete' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span data-step-error-icon class="{{ $resolvedStatus === 'error' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                </span>
                <span data-step-num class="{{ in_array($resolvedStatus, ['complete', 'error'], true) ? 'hidden' : '' }} [&>svg]:size-4">
                    @if ($hasCustomIcon)
                        {{ $icon }}
                    @else
                        {{ $paddedNum }}
                    @endif
                </span>
            </{{ $tag }}>
        </div>

        <div class="mt-2.5 px-2 text-center">
            @if ($title)
                <p data-step-title class="text-xs font-medium {{ $resolvedStatus === 'upcoming' ? 'text-muted' : 'text-primary' }}">{{ $title }}</p>
            @endif
            @if ($description)
                <p class="mt-0.5 text-[11px] text-muted">{{ $description }}</p>
            @endif
        </div>
    @elseif ($isIconBar)
        {{-- Variant 04: Icons Above Continuous Progress Track --}}
        <{{ $tag }}
            @if (filled($href))
                href="{{ $href }}"
                @if ($navigate) wire:navigate @endif
            @else
                type="button"
                data-lazy-steps-trigger
            @endif
            class="flex w-full flex-col text-left focus:outline-none disabled:cursor-not-allowed"
        >
            <span
                data-step-indicator
                class="inline-flex size-9 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200 {{ match ($resolvedStatus) {
                    'complete' => 'bg-accent/15 text-accent',
                    'current' => 'bg-accent/15 text-accent ring-1 ring-accent/35',
                    'error' => 'bg-danger/15 text-danger ring-1 ring-danger/35',
                    default => 'bg-elevated text-muted',
                } }}"
            >
                <span data-step-num class="[&>svg]:size-4">
                    @if ($hasCustomIcon)
                        {{ $icon }}
                    @else
                        {{ $stepNum }}
                    @endif
                </span>
            </span>

            <span
                data-step-bar
                class="mt-3 h-1.5 w-full transition-colors duration-200 group-first/step:rounded-l-full group-last/step:rounded-r-full {{ match ($resolvedStatus) {
                    'complete', 'current' => 'bg-accent',
                    'error' => 'bg-danger',
                    default => 'bg-subtle',
                } }}"
            ></span>

            <div class="mt-2.5 pr-3">
                @if ($title)
                    <p data-step-title class="truncate text-xs font-medium {{ match ($resolvedStatus) {
                        'complete', 'current' => 'text-accent',
                        'error' => 'text-danger',
                        default => 'text-primary',
                    } }}">{{ $title }}</p>
                @endif
                @if ($description)
                    <p class="mt-0.5 truncate text-[11px] text-muted">{{ $description }}</p>
                @endif
            </div>
        </{{ $tag }}>
    @elseif ($isDetailed)
        {{-- Variant 05: Compact Dot Track + Step Label + Title + Status Tag --}}
        <div class="flex w-full items-center">
            <{{ $tag }}
                @if (filled($href))
                    href="{{ $href }}"
                    @if ($navigate) wire:navigate @endif
                @else
                    type="button"
                    data-lazy-steps-trigger
                @endif
                data-step-detailed-dot
                class="relative z-10 inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-all duration-200 focus:outline-none disabled:cursor-not-allowed {{ match ($resolvedStatus) {
                    'complete' => 'bg-accent text-accent-foreground',
                    'current' => 'bg-card text-accent ring-2 ring-accent',
                    'error' => 'bg-danger text-white',
                    default => 'bg-accent/25 text-transparent',
                } }}"
            >
                <span data-step-check class="{{ $resolvedStatus === 'complete' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span data-step-current-dot class="size-2 rounded-full bg-accent {{ $resolvedStatus === 'current' ? '' : 'hidden' }}" aria-hidden="true"></span>
                <span data-step-error-icon class="{{ $resolvedStatus === 'error' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                </span>
            </{{ $tag }}>

            <span
                data-step-connector
                aria-hidden="true"
                class="hidden h-0.5 flex-1 transition-colors duration-200 group-last/step:hidden sm:block {{ $resolvedStatus === 'complete' ? 'bg-accent' : 'bg-subtle' }}"
            ></span>
        </div>

        <div class="mt-2.5 pr-4">
            @if ($stepNum !== null)
                <p class="font-mono text-[11px] text-muted">Step {{ $stepNum }}</p>
            @endif
            @if ($title)
                <p data-step-title class="mt-0.5 text-xs font-semibold {{ $resolvedStatus === 'upcoming' ? 'text-secondary' : 'text-primary' }}">{{ $title }}</p>
            @endif
            <p
                data-step-status-text
                class="mt-0.5 text-[11px] font-medium {{ match ($resolvedStatus) {
                    'complete' => 'text-success',
                    'current' => 'text-accent',
                    'error' => 'text-danger',
                    default => 'text-muted',
                } }}"
            >{{ $statusText }}</p>
        </div>
    @elseif ($isCards)
        <{{ $tag }}
            @if (filled($href))
                href="{{ $href }}"
                @if ($navigate) wire:navigate @endif
            @else
                type="button"
                data-lazy-steps-trigger
            @endif
            data-step-card
            class="flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-all duration-200 focus:outline-none disabled:cursor-not-allowed {{ match ($resolvedStatus) {
                'current' => 'border-accent bg-accent/6 ring-1 ring-accent/20',
                'complete' => 'border-subtle bg-card hover:bg-elevated/45',
                'error' => 'border-danger bg-danger/6 ring-1 ring-danger/20',
                default => 'border-subtle/80 bg-card/60 hover:bg-elevated/30',
            } }}"
        >
            <span
                data-step-indicator
                class="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold transition-colors duration-200 {{ match ($resolvedStatus) {
                    'complete' => 'bg-accent text-accent-foreground',
                    'current' => 'bg-accent/15 text-accent ring-1 ring-accent/35',
                    'error' => 'bg-danger/15 text-danger ring-1 ring-danger/35',
                    default => 'bg-elevated text-muted ring-1 ring-subtle',
                } }}"
            >
                <span data-step-check class="{{ $resolvedStatus === 'complete' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span data-step-error-icon class="{{ $resolvedStatus === 'error' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                </span>
                <span data-step-num class="{{ in_array($resolvedStatus, ['complete', 'error'], true) ? 'hidden' : '' }} [&>svg]:size-3.5">
                    @if ($hasCustomIcon)
                        {{ $icon }}
                    @else
                        {{ $stepNum }}
                    @endif
                </span>
            </span>

            <div class="min-w-0 flex-1">
                @if ($title)
                    <p data-step-title class="truncate text-xs font-medium {{ $resolvedStatus === 'upcoming' ? 'text-muted' : 'text-primary' }}">{{ $title }}</p>
                @endif
                @if ($description)
                    <p class="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">{{ $description }}</p>
                @endif
            </div>
        </{{ $tag }}>
    @elseif ($isVertical)
        <div class="relative flex w-8 shrink-0 flex-col items-center">
            <{{ $tag }}
                @if (filled($href))
                    href="{{ $href }}"
                    @if ($navigate) wire:navigate @endif
                @else
                    type="button"
                    data-lazy-steps-trigger
                @endif
                data-step-indicator
                class="relative z-10 inline-flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed {{ match ($resolvedStatus) {
                    'complete' => 'bg-accent text-accent-foreground',
                    'current' => 'bg-accent/12 text-accent ring-2 ring-accent',
                    'error' => 'bg-danger/12 text-danger ring-2 ring-danger',
                    default => 'bg-elevated text-muted ring-1 ring-subtle',
                } }}"
            >
                <span data-step-check class="{{ $resolvedStatus === 'complete' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span data-step-error-icon class="{{ $resolvedStatus === 'error' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                </span>
                <span data-step-num class="{{ in_array($resolvedStatus, ['complete', 'error'], true) ? 'hidden' : '' }} [&>svg]:size-4">
                    @if ($hasCustomIcon)
                        {{ $icon }}
                    @else
                        {{ $stepNum }}
                    @endif
                </span>
            </{{ $tag }}>

            <span
                data-step-connector
                aria-hidden="true"
                class="my-1 w-0.5 flex-1 rounded-full transition-colors duration-200 group-last/step:hidden {{ $resolvedStatus === 'complete' ? 'bg-accent' : 'bg-subtle' }}"
            ></span>
        </div>

        <div class="min-w-0 flex-1 pt-1 pb-6 group-last/step:pb-0">
            @if ($title)
                <p data-step-title class="text-sm font-medium {{ $resolvedStatus === 'upcoming' ? 'text-muted' : 'text-primary' }}">{{ $title }}</p>
            @endif
            @if ($description)
                <p class="mt-0.5 text-xs leading-relaxed text-secondary">{{ $description }}</p>
            @endif
            @if ($slot->isNotEmpty())
                <div class="mt-2.5">{{ $slot }}</div>
            @endif
        </div>
    @else
        {{-- Horizontal Default Step --}}
        <div class="flex w-full items-center gap-3 sm:gap-0">
            <{{ $tag }}
                @if (filled($href))
                    href="{{ $href }}"
                    @if ($navigate) wire:navigate @endif
                @else
                    type="button"
                    data-lazy-steps-trigger
                @endif
                data-step-indicator
                class="relative z-10 inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed {{ match ($resolvedStatus) {
                    'complete' => 'bg-accent text-accent-foreground',
                    'current' => 'bg-accent/12 text-accent ring-2 ring-accent',
                    'error' => 'bg-danger/12 text-danger ring-2 ring-danger',
                    default => 'bg-elevated text-muted ring-1 ring-subtle',
                } }}"
            >
                <span data-step-check class="{{ $resolvedStatus === 'complete' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                </span>
                <span data-step-error-icon class="{{ $resolvedStatus === 'error' ? '' : 'hidden' }}" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4" /><path d="M12 16h.01" /></svg>
                </span>
                <span data-step-num class="{{ in_array($resolvedStatus, ['complete', 'error'], true) ? 'hidden' : '' }} [&>svg]:size-4">
                    @if ($hasCustomIcon)
                        {{ $icon }}
                    @else
                        {{ $stepNum }}
                    @endif
                </span>
            </{{ $tag }}>

            <span
                data-step-connector
                aria-hidden="true"
                class="mx-2 hidden h-0.5 flex-1 rounded-full transition-colors duration-200 group-last/step:hidden sm:block {{ $resolvedStatus === 'complete' ? 'bg-accent' : 'bg-subtle' }}"
            ></span>

            <div class="min-w-0 flex-1 sm:hidden">
                @if ($title)
                    <p data-step-title class="text-sm font-medium {{ $resolvedStatus === 'upcoming' ? 'text-muted' : 'text-primary' }}">{{ $title }}</p>
                @endif
                @if ($description)
                    <p class="mt-0.5 text-xs text-secondary">{{ $description }}</p>
                @endif
            </div>
        </div>

        <div class="mt-2.5 hidden pr-4 sm:block">
            @if ($title)
                <p data-step-title class="text-xs font-medium {{ $resolvedStatus === 'upcoming' ? 'text-muted' : 'text-primary' }}">{{ $title }}</p>
            @endif
            @if ($description)
                <p class="mt-0.5 text-[11px] leading-relaxed text-muted">{{ $description }}</p>
            @endif
        </div>
    @endif
</li>
