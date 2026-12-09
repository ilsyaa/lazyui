@props([
    'value',
    'label' => null,
    'description' => null,
    'image' => null,
    'disabled' => false,
    'selected' => false,
])

@php
    $resolvedLabel = $label ?? trim(strip_tags((string) $slot));
@endphp

<button
    type="button"
    role="option"
    data-lazy-select-option
    data-value="{{ $value }}"
    data-label="{{ $resolvedLabel }}"
    @if ($description) data-description="{{ $description }}" @endif
    @if ($image) data-image="{{ $image }}" @endif
    @if ($selected) data-selected="true" aria-selected="true" @else aria-selected="false" @endif
    @if ($disabled) disabled aria-disabled="true" @endif
    {{ $attributes->class([
        'lazy-select-option group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors duration-100',
        'cursor-not-allowed opacity-45' => $disabled,
        'cursor-pointer text-primary hover:bg-elevated/75' => ! $disabled,
    ]) }}
>
    @if ($image)
        <img src="{{ $image }}" alt="" data-option-image class="size-4 shrink-0 rounded-xs object-contain">
    @elseif (isset($icon))
        <span data-option-icon class="inline-flex size-4 shrink-0 items-center justify-center text-muted [&>svg]:size-full">
            {{ $icon }}
        </span>
    @endif

    <span class="min-w-0 flex-1">
        <span class="block truncate text-sm font-normal text-primary">
            {{ $label ?? $slot }}
        </span>
        @if ($description)
            <span class="mt-0.5 block truncate text-xs text-muted">{{ $description }}</span>
        @endif
    </span>

    @isset($trailing)
        <span class="shrink-0 text-xs text-muted">{{ $trailing }}</span>
    @endisset

    <span data-option-check class="inline-flex size-4 shrink-0 items-center justify-center text-primary opacity-0 transition-opacity">
        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
        </svg>
    </span>
</button>
