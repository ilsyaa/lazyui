@aware(['orientation' => 'vertical'])

@props([
    'as' => 'a',
    'href' => '#',
    'active' => false,
    'badge' => null,
    'dot' => null,
    'chevron' => false,
    'disabled' => false,
    'navigate' => false,
    'pinnable' => null,
    'pinId' => null,
])

@php
    $isButton = $as === 'button';
    $isHorizontal = $orientation === 'horizontal';
    $itemTitle = trim(strip_tags((string) $slot));

    $inheritedPinnable = $pinnable !== null
        ? (bool) $pinnable
        : (bool) $__env->getConsumableComponentData('pinnable', false);

    $resolvedPinId = null;
    if ($inheritedPinnable && ! $isHorizontal && ! $disabled) {
        if ($pinId !== null && trim((string) $pinId) !== '') {
            $resolvedPinId = trim((string) $pinId);
        } elseif (! $isButton) {
            $rawHref = trim((string) $href);
            if ($rawHref !== '' && $rawHref !== '#' && ! str_starts_with(strtolower($rawHref), 'javascript:')) {
                $path = parse_url($rawHref, PHP_URL_PATH);
                $query = parse_url($rawHref, PHP_URL_QUERY);
                $normalized = ($path !== null && $path !== '' ? $path : $rawHref) . ($query ? '?' . $query : '');
                $resolvedPinId = $normalized !== '' ? $normalized : null;
            }
        }
    }

    $canPin = $resolvedPinId !== null;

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

    $classes = $attributes->class([
        'lazy-nav-item relative z-10 flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-sm transition-colors [[data-orientation=horizontal]_&]:gap-1 [[data-orientation=horizontal]_&]:text-[13px] [[data-orientation=horizontal]_&]:whitespace-nowrap',
        'cursor-pointer' => $isButton && ! $disabled,
        'pointer-events-none opacity-55 select-none text-muted' => $disabled,
        'bg-elevated font-medium text-primary' => $active && ! $disabled,
        'text-secondary hover:text-primary' => ! $active && ! $disabled,
    ]);
@endphp

@if ($canPin)
    <div data-lazy-nav-pin-wrap class="lazy-nav-pin-wrap group/nav-pin relative">
@endif

@if ($isButton)
    <button
        type="button"
        data-lazy-nav-item
        @if ($canPin) data-pin-id="{{ $resolvedPinId }}" @endif
        @if ($disabled) disabled aria-disabled="true" @endif
        @if ($active && ! $disabled) aria-current="page" @endif
        {{ $classes }}
    >
@else
    <a
        data-lazy-nav-item
        @if ($canPin) data-pin-id="{{ $resolvedPinId }}" @endif
        title="{{ $itemTitle }}"
        @if (! $disabled) href="{{ $href }}" @else aria-disabled="true" tabindex="-1" @endif
        @if ($navigate && ! $disabled) wire:navigate @endif
        @if ($active && ! $disabled) aria-current="page" @endif
        {{ $classes }}
    >
@endif
    <span class="flex min-w-0 items-center gap-2.5 in-data-[orientation=horizontal]:gap-1.5">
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

    @if ($chevron)
        <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
        </svg>
    @elseif ($badge !== null || (isset($icon) && $dotClass))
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
@if ($isButton)
    </button>
@else
    </a>
@endif

@if ($canPin)
        <button
            type="button"
            data-lazy-nav-pin="{{ $resolvedPinId }}"
            aria-label="Pin {{ $itemTitle }}"
            aria-pressed="false"
            title="Pin {{ $itemTitle }}"
            class="lazy-nav-pin-btn absolute top-1/2 right-1.5 z-20 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-[opacity,color,background-color,transform] duration-150 hover:bg-card hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M12 17v5" />
                <path data-pin-head d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
            </svg>
        </button>
    </div>
@endif
