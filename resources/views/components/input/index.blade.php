@props([
    'type' => 'text',
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'size' => 'md',
    'variant' => 'outline',
    'prefix' => null,
    'suffix' => null,
    'kbd' => null,
    'clearable' => false,
    'revealable' => false,
    'copyable' => false,
    'loading' => false,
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
    $isFile = $type === 'file';
    $isPasswordReveal = $revealable && $type === 'password';
    $inputId = $id ?? $attributes->get('id') ?? ($label ? uniqid('lazy-input-') : null);

    $sizeConfig = match ($size) {
        'xs' => ['box' => 'h-7 rounded-md text-xs', 'px' => 'px-2.5', 'gap' => 'gap-1.5', 'icon' => 'size-3.5', 'btn' => 'size-5'],
        'sm' => ['box' => 'h-8 rounded-lg text-xs', 'px' => 'px-2.5', 'gap' => 'gap-1.5', 'icon' => 'size-3.5', 'btn' => 'size-6'],
        'lg' => ['box' => 'h-10 rounded-lg text-sm', 'px' => 'px-3.5', 'gap' => 'gap-2.5', 'icon' => 'size-4', 'btn' => 'size-7'],
        default => ['box' => 'h-9 rounded-lg text-sm', 'px' => 'px-3', 'gap' => 'gap-2', 'icon' => 'size-4', 'btn' => 'size-6'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-input-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-input-surface bg-card focus-within:border-accent',
    };

    $hasPrefix = isset($prefix) || filled($prefix);
    $hasSuffix = isset($suffix) || filled($suffix);
    $hasTrailing = $loading || $clearable || $isPasswordReveal || $copyable || $kbd || isset($iconTrailing) || $hasSuffix;
@endphp

<div
    data-lazy-input
    @if ($clearable) data-clearable @endif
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
            'lazy-input-box relative flex w-full items-center transition-[color,background-color,border-color,box-shadow] duration-150',
            $sizeConfig['box'],
            $sizeConfig['px'],
            $sizeConfig['gap'],
            $variantClass,
            'opacity-55 pointer-events-none' => $disabled,
            'bg-elevated/45' => $readonly && ! $disabled,
            'pl-1.5' => $isFile,
        ])
    >
        @isset($icon)
            <span class="{{ $sizeConfig['icon'] }} inline-flex shrink-0 items-center justify-center text-muted [&>svg]:size-full">
                {{ $icon }}
            </span>
        @endisset

        @if (isset($prefix))
            <span class="shrink-0 select-none text-muted">{{ $prefix }}</span>
        @elseif (filled($prefix))
            <span class="shrink-0 select-none text-muted">{{ $prefix }}</span>
        @endif

        <input
            type="{{ $type }}"
            @if ($inputId) id="{{ $inputId }}" @endif
            @if ($name) name="{{ $name }}" @endif
            @disabled($disabled)
            @readonly($readonly)
            @required($required)
            @if ($isInvalid) aria-invalid="true" @endif
            {{ $attributes->except(['class', 'id'])->class([
                'lazy-input-field min-w-0 flex-1 bg-transparent text-primary placeholder:text-muted focus:outline-none disabled:cursor-not-allowed',
                'lazy-input-file' => $isFile,
            ]) }}
        >

        @if ($hasTrailing)
            <div class="flex shrink-0 items-center gap-1">
                @if ($loading)
                    <svg
                        class="{{ $sizeConfig['icon'] }} animate-spin text-muted"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        aria-hidden="true"
                    >
                        <path d="M12 3a9 9 0 1 0 9 9" />
                    </svg>
                @endif

                @if ($clearable && ! $disabled && ! $readonly)
                    <button
                        type="button"
                        data-lazy-input-clear
                        aria-label="Clear input"
                        class="hidden {{ $sizeConfig['btn'] }} items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                @endif

                @if ($isPasswordReveal)
                    <button
                        type="button"
                        data-lazy-input-reveal
                        aria-label="Show password"
                        aria-pressed="false"
                        class="inline-flex {{ $sizeConfig['btn'] }} items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg data-eye-open class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                            <circle cx="12" cy="12" r="3" />
                        </svg>
                        <svg data-eye-closed class="hidden size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                            <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                            <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                            <path d="m2 2 20 20" />
                        </svg>
                    </button>
                @endif

                @if ($copyable)
                    <button
                        type="button"
                        data-lazy-input-copy
                        aria-label="Copy value"
                        class="inline-flex {{ $sizeConfig['btn'] }} items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary"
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

                @if ($kbd)
                    <kbd class="inline-flex h-5 items-center rounded bg-elevated px-1.5 font-mono text-[11px] text-muted select-none">
                        {{ $kbd }}
                    </kbd>
                @endif

                @isset($iconTrailing)
                    <span class="{{ $sizeConfig['icon'] }} inline-flex shrink-0 items-center justify-center text-muted [&>svg]:size-full">
                        {{ $iconTrailing }}
                    </span>
                @endisset

                @if (isset($suffix))
                    <span class="shrink-0 select-none text-muted">{{ $suffix }}</span>
                @elseif (filled($suffix))
                    <span class="shrink-0 select-none text-muted">{{ $suffix }}</span>
                @endif
            </div>
        @endif
    </div>

    @if ($resolvedError)
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
