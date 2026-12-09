@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'value' => null,
    'size' => 'md',
    'variant' => 'outline',
    'rows' => 3,
    'resize' => 'vertical',
    'maxlength' => null,
    'showCount' => false,
    'clearable' => false,
    'copyable' => false,
    'invalid' => false,
    'disabled' => false,
    'readonly' => false,
    'required' => false,
])

@php
    $resolvedError = $error;
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }

    $isInvalid = $invalid || filled($resolvedError);
    $isAutoResize = $resize === 'auto';
    $inputId = $id ?? $attributes->get('id') ?? ($label ? uniqid('lazy-textarea-') : null);
    $initialValue = $slot->isNotEmpty() ? (string) $slot : (string) ($value ?? '');

    $sizeConfig = match ($size) {
        'sm' => ['box' => 'rounded-lg text-xs', 'pad' => 'px-2.5 py-2'],
        'lg' => ['box' => 'rounded-lg text-sm', 'pad' => 'px-3.5 py-2.5'],
        default => ['box' => 'rounded-lg text-sm', 'pad' => 'px-3 py-2'],
    };

    $resizeClass = match ($resize) {
        'none', 'auto' => 'resize-none',
        'horizontal' => 'resize-x',
        'both' => 'resize',
        default => 'resize-y',
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-textarea-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-textarea-surface bg-card focus-within:border-accent',
    };

    $hasFloatingTools = ($clearable && ! $disabled && ! $readonly) || $copyable;
@endphp

<div
    data-lazy-textarea
    @if ($clearable) data-clearable @endif
    @if ($isAutoResize) data-auto-resize @endif
    @if ($showCount) data-show-count @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label
                    @if ($inputId) for="{{ $inputId }}" @endif
                    class="text-xs font-medium text-primary"
                >
                    {{ $label }}
                    @if ($required)
                        <span class="text-danger" aria-hidden="true">*</span>
                    @endif
                </label>
            @endif

            @if (isset($labelTrailing))
                <div class="text-xs text-muted">{{ $labelTrailing }}</div>
            @elseif (filled($labelTrailing))
                <span class="text-xs text-muted">{{ $labelTrailing }}</span>
            @endif
        </div>
    @endif

    <div
        @class([
            'lazy-textarea-box relative flex w-full flex-col transition-[color,background-color,border-color,box-shadow] duration-150',
            $sizeConfig['box'],
            $variantClass,
            'opacity-55 pointer-events-none' => $disabled,
            'bg-elevated/45' => $readonly && ! $disabled,
        ])
    >
        @if ($hasFloatingTools)
            <div class="absolute top-2 right-2 z-10 flex items-center gap-1">
                @if ($clearable && ! $disabled && ! $readonly)
                    <button
                        type="button"
                        data-lazy-textarea-clear
                        aria-label="Clear text"
                        class="hidden size-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                @endif

                @if ($copyable)
                    <button
                        type="button"
                        data-lazy-textarea-copy
                        aria-label="Copy text"
                        class="inline-flex size-6 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg data-copy-icon class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                        </svg>
                        <svg data-check-icon class="hidden size-3.5 text-success" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M20 6 9 17l-5-5" />
                        </svg>
                    </button>
                @endif
            </div>
        @endif

        <textarea
            @if ($inputId) id="{{ $inputId }}" @endif
            @if ($name) name="{{ $name }}" @endif
            rows="{{ $rows }}"
            @if ($maxlength) maxlength="{{ $maxlength }}" @endif
            @disabled($disabled)
            @readonly($readonly)
            @required($required)
            @if ($isInvalid) aria-invalid="true" @endif
            {{ $attributes->except(['class', 'id', 'value'])->class([
                'lazy-textarea-field w-full bg-transparent leading-relaxed text-primary placeholder:text-muted focus:outline-none disabled:cursor-not-allowed',
                $sizeConfig['pad'],
                $resizeClass,
                'pr-14' => $clearable && $copyable,
                'pr-9' => ($clearable xor $copyable),
            ]) }}
        >{{ $initialValue }}</textarea>

        @isset($actions)
            <div class="flex items-center justify-between gap-2 border-t border-subtle/60 px-3 py-2">
                {{ $actions }}
            </div>
        @endisset
    </div>

    @if ($resolvedError || $hint || $showCount)
        <div class="mt-1.5 flex items-start justify-between gap-3">
            <div class="min-w-0">
                @if ($resolvedError)
                    <p class="text-xs text-danger">{{ $resolvedError }}</p>
                @elseif ($hint)
                    <p class="text-xs text-muted">{{ $hint }}</p>
                @endif
            </div>

            @if ($showCount)
                <span data-lazy-textarea-count class="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                    {{ mb_strlen($initialValue) }}@if ($maxlength) / {{ $maxlength }}@endif
                </span>
            @endif
        </div>
    @endif
</div>
