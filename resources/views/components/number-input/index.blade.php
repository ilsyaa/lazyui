@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'value' => null,
    'placeholder' => null,
    'min' => null,
    'max' => null,
    'step' => 1,
    'precision' => null,
    'controls' => 'split',
    'prefix' => null,
    'suffix' => null,
    'size' => 'md',
    'variant' => 'outline',
    'clampOnBlur' => true,
    'allowEmpty' => true,
    'wheel' => false,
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
    $inputId = $id ?? $attributes->get('id') ?? uniqid('lazy-number-');

    $resolvedValue = $name ? old($name, $value) : $value;
    if (is_bool($resolvedValue)) {
        $resolvedValue = null;
    }

    $resolvedPrecision = $precision;
    if ($resolvedPrecision === null) {
        $stepStr = rtrim(rtrim(sprintf('%.10F', (float) $step), '0'), '.');
        $dotPos = strpos($stepStr, '.');
        $resolvedPrecision = $dotPos === false ? 0 : strlen(substr($stepStr, $dotPos + 1));
    }
    $resolvedPrecision = max(0, (int) $resolvedPrecision);

    if ($resolvedValue !== null && $resolvedValue !== '' && is_numeric($resolvedValue)) {
        $formattedInitial = $resolvedPrecision > 0
            ? number_format((float) $resolvedValue, $resolvedPrecision, '.', '')
            : (string) (int) round((float) $resolvedValue);
    } else {
        $formattedInitial = $resolvedValue === null ? '' : (string) $resolvedValue;
    }

    $sizeConfig = match ($size) {
        'xs' => ['box' => 'h-7 rounded-md text-xs', 'px' => 'px-2.5', 'padBtn' => 'px-1', 'gap' => 'gap-1', 'btn' => 'size-5 rounded', 'icon' => 'size-3'],
        'sm' => ['box' => 'h-8 rounded-lg text-xs', 'px' => 'px-2.5', 'padBtn' => 'px-1', 'gap' => 'gap-1.5', 'btn' => 'size-6 rounded-md', 'icon' => 'size-3.5'],
        'lg' => ['box' => 'h-10 rounded-lg text-sm', 'px' => 'px-3.5', 'padBtn' => 'px-1.5', 'gap' => 'gap-2', 'btn' => 'size-7 rounded-md', 'icon' => 'size-4'],
        default => ['box' => 'h-9 rounded-lg text-sm', 'px' => 'px-3', 'padBtn' => 'px-1.5', 'gap' => 'gap-1.5', 'btn' => 'size-6 rounded-md', 'icon' => 'size-3.5'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-input-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-input-surface bg-card focus-within:border-accent',
    };

    $controlsMode = in_array($controls, ['split', 'stacked', 'none'], true) ? $controls : 'split';
    $hasPrefix = isset($prefix) || filled($prefix);
    $hasSuffix = isset($suffix) || filled($suffix);
    $atMin = $min !== null && $formattedInitial !== '' && (float) $formattedInitial <= (float) $min;
    $atMax = $max !== null && $formattedInitial !== '' && (float) $formattedInitial >= (float) $max;
@endphp

<div
    data-lazy-number
    data-step="{{ $step }}"
    data-precision="{{ $resolvedPrecision }}"
    @if ($min !== null) data-min="{{ $min }}" @endif
    @if ($max !== null) data-max="{{ $max }}" @endif
    data-clamp-on-blur="{{ $clampOnBlur ? 'true' : 'false' }}"
    data-allow-empty="{{ $allowEmpty ? 'true' : 'false' }}"
    data-wheel="{{ $wheel ? 'true' : 'false' }}"
    @if ($disabled) data-disabled="true" @endif
    @if ($readonly) data-readonly="true" @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label for="{{ $inputId }}" class="text-xs font-medium text-primary">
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
            $controlsMode === 'none' ? $sizeConfig['px'] : $sizeConfig['padBtn'],
            $sizeConfig['gap'],
            $variantClass,
            'opacity-55 pointer-events-none' => $disabled,
        ])
    >
        @if ($controlsMode === 'split')
            <button
                type="button"
                data-lazy-number-dec
                aria-label="Decrease value"
                @disabled($disabled || $readonly || $atMin)
                class="inline-flex {{ $sizeConfig['btn'] }} shrink-0 cursor-pointer items-center justify-center text-muted transition-colors hover:bg-elevated hover:text-primary active:scale-95 disabled:pointer-events-none disabled:opacity-35"
            >
                <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                </svg>
            </button>
        @endif

        <div @class([
            'flex min-w-0 flex-1 items-center gap-1.5',
            'pl-1.5' => $controlsMode === 'stacked',
        ])>
            @if ($hasPrefix)
                <span class="shrink-0 select-none text-muted">{{ $prefix }}</span>
            @endif

            <input
                type="text"
                inputmode="decimal"
                role="spinbutton"
                id="{{ $inputId }}"
                @if ($name) name="{{ $name }}" @endif
                value="{{ $formattedInitial }}"
                @if ($placeholder !== null) placeholder="{{ $placeholder }}" @endif
                @if ($min !== null) aria-valuemin="{{ $min }}" @endif
                @if ($max !== null) aria-valuemax="{{ $max }}" @endif
                @if ($formattedInitial !== '') aria-valuenow="{{ $formattedInitial }}" @endif
                @if ($disabled) disabled @endif
                @if ($readonly) readonly @endif
                @if ($required) required @endif
                @if ($isInvalid) aria-invalid="true" @endif
                data-lazy-number-input
                {{ $attributes->except(['class', 'id', 'type', 'value']) }}
                @class([
                    'min-w-0 flex-1 bg-transparent font-mono tabular-nums text-primary placeholder:text-muted focus:outline-none',
                    'text-center' => $controlsMode === 'split' && ! $hasPrefix && ! $hasSuffix,
                    'text-left' => $controlsMode !== 'split' || $hasPrefix || $hasSuffix,
                ])
            />

            @if ($hasSuffix)
                <span class="shrink-0 select-none text-muted">{{ $suffix }}</span>
            @endif
        </div>

        @if ($controlsMode === 'split')
            <button
                type="button"
                data-lazy-number-inc
                aria-label="Increase value"
                @disabled($disabled || $readonly || $atMax)
                class="inline-flex {{ $sizeConfig['btn'] }} shrink-0 cursor-pointer items-center justify-center text-muted transition-colors hover:bg-elevated hover:text-primary active:scale-95 disabled:pointer-events-none disabled:opacity-35"
            >
                <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                </svg>
            </button>
        @elseif ($controlsMode === 'stacked')
            <div class="flex shrink-0 flex-col gap-0.5">
                <button
                    type="button"
                    data-lazy-number-inc
                    aria-label="Increase value"
                    @disabled($disabled || $readonly || $atMax)
                    class="inline-flex h-3 w-5 cursor-pointer items-center justify-center rounded-sm text-muted transition-colors hover:bg-elevated hover:text-primary disabled:pointer-events-none disabled:opacity-35"
                >
                    <svg class="size-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m18 15-6-6-6 6" />
                    </svg>
                </button>
                <button
                    type="button"
                    data-lazy-number-dec
                    aria-label="Decrease value"
                    @disabled($disabled || $readonly || $atMin)
                    class="inline-flex h-3 w-5 cursor-pointer items-center justify-center rounded-sm text-muted transition-colors hover:bg-elevated hover:text-primary disabled:pointer-events-none disabled:opacity-35"
                >
                    <svg class="size-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </button>
            </div>
        @endif
    </div>

    @if ($resolvedError)
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
