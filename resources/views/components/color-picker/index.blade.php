@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'placeholder' => 'Select color...',
    'value' => null,
    'swatches' => true,
    'alpha' => false,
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
    $pickerId = $id ?? $attributes->get('id') ?? uniqid('lazy-colorpicker-');

    $rawValue = $value;
    if ($rawValue === null && $cleanName && request()->hasSession()) {
        $oldVal = old($cleanName);
        if ($oldVal !== null) {
            $rawValue = $oldVal;
        }
    }

    $normalizedValue = '';
    if (is_string($rawValue) && preg_match('/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/', trim($rawValue))) {
        $normalizedValue = strtoupper(trim($rawValue));
    }

    $defaultSwatches = [
        '#18181B', '#71717A', '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#22C55E',
        '#10B981', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#FFFFFF',
    ];

    $resolvedSwatches = match (true) {
        is_array($swatches) => array_values($swatches),
        $swatches === true => $defaultSwatches,
        default => [],
    };

    $sizeConfig = match ($size) {
        'xs' => ['box' => 'h-7 rounded-md text-xs', 'px' => 'px-2.5', 'swatch' => 'size-3.5', 'icon' => 'size-3.5'],
        'sm' => ['box' => 'h-8 rounded-lg text-xs', 'px' => 'px-2.5', 'swatch' => 'size-4', 'icon' => 'size-3.5'],
        'lg' => ['box' => 'h-10 rounded-lg text-sm', 'px' => 'px-3.5', 'swatch' => 'size-4.5', 'icon' => 'size-4'],
        default => ['box' => 'h-9 rounded-lg text-sm', 'px' => 'px-3', 'swatch' => 'size-4', 'icon' => 'size-4'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-colorpicker-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-colorpicker-surface bg-card focus-within:border-accent',
    };

    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    id="{{ $pickerId }}"
    data-lazy-colorpicker
    data-placeholder="{{ $placeholder }}"
    @if ($alpha) data-alpha @endif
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

    @if ($resolvedSwatches !== [])
        <script type="application/json" data-lazy-colorpicker-swatches>@json($resolvedSwatches, $jsonFlags)</script>
    @endif

    @if ($cleanName)
        <input
            type="hidden"
            name="{{ $cleanName }}"
            value="{{ $normalizedValue }}"
            data-lazy-colorpicker-input
            @if ($required) required @endif
            @disabled($disabled)
        >
    @endif

    <button
        id="{{ $pickerId }}-trigger"
        type="button"
        data-lazy-colorpicker-trigger
        aria-haspopup="dialog"
        aria-expanded="false"
        aria-controls="{{ $pickerId }}-panel"
        @if ($isInvalid) aria-invalid="true" @endif
        @disabled($disabled)
        @class([
            'lazy-colorpicker-trigger group flex w-full items-center gap-2 text-left transition-all duration-150 focus:outline-none',
            $sizeConfig['box'],
            $sizeConfig['px'],
            $variantClass,
            'cursor-not-allowed opacity-50' => $disabled,
            'cursor-pointer' => ! $disabled,
        ])
    >
        <span
            data-lazy-colorpicker-preview
            class="lazy-cp-checker relative {{ $sizeConfig['swatch'] }} shrink-0 overflow-hidden rounded border border-black/15 dark:border-white/15"
        >
            <span
                data-lazy-colorpicker-swatch-fill
                class="absolute inset-0"
                @if ($normalizedValue !== '') style="background-color: {{ $normalizedValue }}" @endif
            ></span>
        </span>

        <span
            data-lazy-colorpicker-display
            @class([
                'min-w-0 flex-1 truncate font-mono text-xs tabular-nums',
                'text-muted' => $normalizedValue === '',
                'text-primary' => $normalizedValue !== '',
            ])
        >
            {{ $normalizedValue !== '' ? $normalizedValue : $placeholder }}
        </span>

        @if ($clearable && ! $disabled)
            <span
                role="button"
                tabindex="-1"
                data-lazy-colorpicker-clear
                aria-label="Clear color"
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

    {{-- Floating Color Picker Panel --}}
    <div
        id="{{ $pickerId }}-panel"
        role="dialog"
        aria-label="Choose color"
        data-lazy-colorpicker-panel
        class="lazy-colorpicker-panel lazy-surface fixed z-60 hidden w-64 overflow-hidden rounded-xl bg-card p-3 text-primary"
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
