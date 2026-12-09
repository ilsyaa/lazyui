@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'placeholder' => 'Select time...',
    'value' => null,
    'format' => '24h',
    'seconds' => false,
    'step' => 1,
    'min' => null,
    'max' => null,
    'presets' => false,
    'size' => 'md',
    'variant' => 'outline',
    'clearable' => true,
    'invalid' => false,
    'disabled' => false,
    'required' => false,
])

@php
    $resolvedError = $error;
    $cleanName = $name ? rtrim($name, '[]') : null;
    if ($resolvedError === null && $cleanName && isset($errors) && $errors->has($cleanName)) {
        $resolvedError = $errors->first($cleanName);
    }

    $isInvalid = $invalid || filled($resolvedError);
    $pickerId = $id ?? $attributes->get('id') ?? uniqid('lazy-timepicker-');
    $resolvedFormat = $format === '12h' ? '12h' : '24h';
    $resolvedStep = max(1, min(60, (int) $step));

    $rawValue = $value;
    if ($rawValue === null && $cleanName && request()->hasSession()) {
        $oldVal = old($cleanName);
        if ($oldVal !== null) {
            $rawValue = $oldVal;
        }
    }

    $normalizedValue = '';
    $displayText = '';

    if (is_string($rawValue) && preg_match('/^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/', trim($rawValue), $m)) {
        $h = (int) $m[1];
        $minVal = (int) $m[2];
        $secVal = isset($m[3]) ? (int) $m[3] : 0;

        $normalizedValue = $seconds
            ? sprintf('%02d:%02d:%02d', $h, $minVal, $secVal)
            : sprintf('%02d:%02d', $h, $minVal);

        if ($resolvedFormat === '12h') {
            $period = $h >= 12 ? 'PM' : 'AM';
            $h12 = $h % 12 ?: 12;
            $displayText = $seconds
                ? sprintf('%02d:%02d:%02d %s', $h12, $minVal, $secVal, $period)
                : sprintf('%02d:%02d %s', $h12, $minVal, $period);
        } else {
            $displayText = $normalizedValue;
        }
    }

    $sizeConfig = match ($size) {
        'xs' => ['box' => 'h-7 rounded-md text-xs', 'px' => 'px-2.5', 'icon' => 'size-3.5'],
        'sm' => ['box' => 'h-8 rounded-lg text-xs', 'px' => 'px-2.5', 'icon' => 'size-3.5'],
        'lg' => ['box' => 'h-10 rounded-lg text-sm', 'px' => 'px-3.5', 'icon' => 'size-4'],
        default => ['box' => 'h-9 rounded-lg text-sm', 'px' => 'px-3', 'icon' => 'size-4'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-timepicker-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-timepicker-surface bg-card focus-within:border-accent',
    };

    $customPresets = is_array($presets) ? array_values($presets) : [];
    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    id="{{ $pickerId }}"
    data-lazy-timepicker
    data-format="{{ $resolvedFormat }}"
    data-step="{{ $resolvedStep }}"
    data-placeholder="{{ $placeholder }}"
    @if ($seconds) data-seconds @endif
    @if ($min) data-min="{{ $min }}" @endif
    @if ($max) data-max="{{ $max }}" @endif
    @if ($presets) data-presets @endif
    @if ($clearable) data-clearable @endif
    @if ($cleanName) data-name="{{ $cleanName }}" @endif
    @if ($disabled) data-disabled @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label for="{{ $pickerId }}-trigger" class="text-xs font-medium text-primary">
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

    @if ($customPresets !== [])
        <script type="application/json" data-lazy-timepicker-presets>@json($customPresets, $jsonFlags)</script>
    @endif

    @if ($cleanName)
        <input
            type="hidden"
            name="{{ $cleanName }}"
            value="{{ $normalizedValue }}"
            data-lazy-timepicker-input
            @if ($required) required @endif
            @disabled($disabled)
        >
    @endif

    <button
        id="{{ $pickerId }}-trigger"
        type="button"
        data-lazy-timepicker-trigger
        aria-haspopup="dialog"
        aria-expanded="false"
        aria-controls="{{ $pickerId }}-panel"
        @if ($isInvalid) aria-invalid="true" @endif
        @disabled($disabled)
        @class([
            'lazy-timepicker-trigger group flex w-full items-center gap-2 text-left transition-all duration-150 focus:outline-none',
            $sizeConfig['box'],
            $sizeConfig['px'],
            $variantClass,
            'cursor-not-allowed opacity-50' => $disabled,
            'cursor-pointer' => ! $disabled,
        ])
    >
        <svg
            class="{{ $sizeConfig['icon'] }} shrink-0 text-muted transition-colors group-hover:text-primary"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>

        <span
            data-lazy-timepicker-display
            @class([
                'min-w-0 flex-1 truncate tabular-nums',
                'text-muted' => $displayText === '',
                'text-primary' => $displayText !== '',
            ])
        >
            {{ $displayText !== '' ? $displayText : $placeholder }}
        </span>

        @if ($clearable && ! $disabled)
            <span
                role="button"
                tabindex="-1"
                data-lazy-timepicker-clear
                aria-label="Clear time"
                @class([
                    'inline-flex size-4 shrink-0 items-center justify-center rounded text-muted transition-colors hover:bg-elevated hover:text-primary',
                    'hidden' => $normalizedValue === '',
                ])
            >
                <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                </svg>
            </span>
        @endif

        <svg
            class="{{ $sizeConfig['icon'] }} shrink-0 text-muted transition-transform duration-150 group-data-[open=true]:rotate-180"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
        >
            <path d="m6 9 6 6 6-6" />
        </svg>
    </button>

    {{-- Floating Time Picker Panel --}}
    <div
        id="{{ $pickerId }}-panel"
        role="dialog"
        aria-label="Choose time"
        data-lazy-timepicker-panel
        class="lazy-timepicker-panel lazy-surface fixed z-60 hidden overflow-hidden rounded-xl bg-card text-primary"
    ></div>

    @if ($resolvedError)
        <p class="mt-1.5 flex items-center gap-1.5 text-xs text-danger">
            <svg class="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{{ $resolvedError }}</span>
        </p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
