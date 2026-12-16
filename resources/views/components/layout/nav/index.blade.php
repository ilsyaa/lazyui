@props([
    'label' => 'Navigation',
    'orientation' => 'vertical',
    'hoverGlide' => true,
    'pinnable' => false,
    'pinLabel' => 'Pinned',
    'pinStorageKey' => null,
    'maxPins' => 6,
])

@php
    $isHorizontal = $orientation === 'horizontal';
    $isPinnable = (bool) $pinnable && ! $isHorizontal;
    $resolvedPinKey = $pinStorageKey ?: 'lazy_nav_pins:' . \Illuminate\Support\Str::slug($label ?: 'navigation');
    $resolvedMaxPins = max(1, (int) $maxPins);
    $hasHiddenClass = preg_match('/(?:^|\s)hidden(?:\s|$)/', (string) $attributes->get('class')) === 1;
@endphp

<nav
    aria-label="{{ $label }}"
    @if ($hoverGlide) data-lazy-nav @endif
    @if ($isPinnable)
        data-lazy-nav-pinnable
        data-pin-label="{{ $pinLabel }}"
        data-pin-storage-key="{{ $resolvedPinKey }}"
        data-max-pins="{{ $resolvedMaxPins }}"
    @endif
    data-orientation="{{ $isHorizontal ? 'horizontal' : 'vertical' }}"
    {{ $attributes->class([
        'relative',
        'space-y-4' => ! $isHorizontal,
        'flex' => $isHorizontal && ! $hasHiddenClass,
        'min-w-0 flex-1 items-center gap-1 overflow-hidden [&>*]:shrink-0' => $isHorizontal,
    ]) }}
>
    @if ($hoverGlide)
        <span
            data-lazy-nav-indicator
            aria-hidden="true"
            class="lazy-nav-indicator pointer-events-none absolute top-0 left-0 z-0 m-0 rounded-lg bg-elevated/60 opacity-0"
        ></span>
    @endif

    @if ($isPinnable)
        <div data-lazy-nav-pinned hidden class="space-y-1">
            <div data-lazy-nav-section-label class="px-2.5 py-1 text-xs font-medium text-muted">
                <span>{{ $pinLabel }}</span>
            </div>
            <div data-lazy-nav-pinned-list class="space-y-0.5"></div>
        </div>
    @endif

    {{ $slot }}
</nav>
