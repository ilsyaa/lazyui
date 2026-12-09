@props([
    'step',
])

@aware([
    'current' => 1,
])

@php
    $stepNum = (int) $step;
    $isActive = $stepNum === (int) $current;
@endphp

<div
    data-lazy-steps-panel
    data-step="{{ $stepNum }}"
    @if (! $isActive) hidden @endif
    {{ $attributes->class(['w-full']) }}
>
    {{ $slot }}
</div>
