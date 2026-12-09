@props([
    'id' => null,
    'type' => 'area',
    'series' => [],
    'categories' => [],
    'height' => 280,
    'colors' => null,
    'stacked' => false,
    'horizontal' => false,
    'sparkline' => false,
    'toolbar' => false,
    'legend' => true,
    'grid' => true,
    'curve' => 'smooth',
    'options' => [],
])

@php
    $chartId = $id ?? $attributes->get('id') ?? 'lazy-chart-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));

    $chartConfig = [
        'type' => $type,
        'series' => array_values(is_array($series) ? $series : []),
        'categories' => array_values(is_array($categories) ? $categories : []),
        'height' => $height,
        'colors' => is_array($colors) && $colors !== [] ? array_values($colors) : null,
        'stacked' => (bool) $stacked,
        'horizontal' => (bool) $horizontal,
        'sparkline' => (bool) $sparkline,
        'toolbar' => (bool) $toolbar,
        'legend' => (bool) $legend,
        'grid' => (bool) $grid,
        'curve' => $curve,
        'options' => is_array($options) ? $options : [],
    ];
    $minHeight = is_numeric($height) ? $height . 'px' : $height;
@endphp

<div
    id="{{ $chartId }}"
    data-lazy-chart
    data-chart-config='@json($chartConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)'
    {{ $attributes->only('class')->class(['lazy-chart w-full']) }}
>
    <div wire:ignore data-lazy-chart-canvas class="w-full" style="min-height: {{ $minHeight }};"></div>
</div>
