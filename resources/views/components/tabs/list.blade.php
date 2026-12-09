@aware([
    'variant' => 'pill',
    'size' => 'md',
])

@php
    $isVertical = $variant === 'vertical';
    $isUnderline = $variant === 'underline';

    $listClass = match ($variant) {
        'underline' => 'relative flex w-full items-center gap-1 overflow-x-auto scroll-px-2 border-b border-subtle/60',
        'vertical' => 'relative flex w-full shrink-0 flex-col gap-1 sm:w-48',
        default => 'relative inline-flex max-w-full items-center gap-1 overflow-x-auto scroll-px-2 rounded-xl bg-elevated/70 p-1',
    };

    $indicatorClass = match ($variant) {
        'underline' => 'lazy-tabs-indicator pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-accent',
        'vertical' => 'lazy-tabs-indicator lazy-tabs-indicator-vertical pointer-events-none absolute top-0 left-0 w-full rounded-lg bg-card',
        default => 'lazy-tabs-indicator lazy-tabs-indicator-pill pointer-events-none absolute top-1 bottom-1 left-0 rounded-lg bg-card',
    };
@endphp

<div
    role="tablist"
    aria-orientation="{{ $isVertical ? 'vertical' : 'horizontal' }}"
    data-lazy-tabs-list
    {{ $attributes->class([$listClass]) }}
>
    <span data-lazy-tabs-indicator aria-hidden="true" class="{{ $indicatorClass }} opacity-0"></span>
    {{ $slot }}
</div>
