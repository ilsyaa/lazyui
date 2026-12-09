@props([
    'id' => null,
    'current' => 1,
    'orientation' => 'horizontal',
    'variant' => 'default',
    'linear' => true,
    'validate' => true,
])

@php
    $stepsId = $id ?? $attributes->get('id') ?? 'lazy-steps-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $isVertical = $orientation === 'vertical';
    $listClass = match (true) {
        $isVertical => 'flex flex-col',
        $variant === 'cards' => 'flex flex-col gap-3 sm:flex-row sm:items-stretch',
        $variant === 'chevron' => 'flex flex-col gap-1.5 sm:flex-row sm:gap-0',
        $variant === 'bar' => 'flex flex-col gap-3 sm:flex-row sm:gap-2',
        $variant === 'centered' => 'flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0',
        $variant === 'icon-bar' => 'flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0',
        $variant === 'detailed' => 'flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0',
        default => 'flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-0',
    };
@endphp

<div
    id="{{ $stepsId }}"
    data-lazy-steps
    data-current="{{ (int) $current }}"
    data-orientation="{{ $orientation }}"
    data-variant="{{ $variant }}"
    data-linear="{{ $linear ? 'true' : 'false' }}"
    data-validate="{{ $validate ? 'true' : 'false' }}"
    {{ $attributes->except(['id'])->class(['w-full']) }}
>
    <ol data-lazy-steps-list class="list-none {{ $listClass }}">
        {{ $slot }}
    </ol>

    @isset($panels)
        <div data-lazy-steps-panels class="mt-6">
            {{ $panels }}
        </div>
    @endisset
</div>
