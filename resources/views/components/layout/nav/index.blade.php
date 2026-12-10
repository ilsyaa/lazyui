@props([
    'label' => 'Navigation',
    'orientation' => 'vertical',
    'hoverGlide' => true,
])

@php
    $isHorizontal = $orientation === 'horizontal';
    $hasHiddenClass = preg_match('/(?:^|\s)hidden(?:\s|$)/', (string) $attributes->get('class')) === 1;
@endphp

<nav
    aria-label="{{ $label }}"
    @if ($hoverGlide) data-lazy-nav @endif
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

    {{ $slot }}
</nav>
