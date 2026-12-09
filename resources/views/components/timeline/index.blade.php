@props([
    'id' => null,
    'compact' => false,
    'line' => 'solid',
    'animate' => true,
])

@php
    $timelineId = $id ?? $attributes->get('id');
@endphp

<ol
    @if ($timelineId) id="{{ $timelineId }}" @endif
    data-lazy-timeline
    data-compact="{{ $compact ? 'true' : 'false' }}"
    data-line="{{ $line }}"
    data-animate="{{ $animate ? 'true' : 'false' }}"
    {{ $attributes->except(['id'])->class(['group/timeline relative w-full list-none space-y-0']) }}
>
    {{ $slot }}
</ol>
