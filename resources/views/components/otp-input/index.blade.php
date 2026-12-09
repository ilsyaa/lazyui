@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'value' => null,
    'length' => 6,
    'separatorAt' => null,
    'type' => 'numeric',
    'uppercase' => false,
    'mask' => false,
    'size' => 'md',
    'variant' => 'outline',
    'autofocus' => false,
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
    $otpId = $id ?? $attributes->get('id') ?? uniqid('lazy-otp-');
    $slotCount = max(2, min(12, (int) $length));
    $resolvedType = $type === 'alphanumeric' ? 'alphanumeric' : 'numeric';

    // Resolve initial value (explicit value or Laravel old() when session active)
    $rawValue = $value;
    if ($rawValue === null && $name && request()->hasSession()) {
        $oldVal = old($name);
        if (is_string($oldVal) || is_numeric($oldVal)) {
            $rawValue = (string) $oldVal;
        }
    }

    $initialString = is_string($rawValue) || is_numeric($rawValue) ? (string) $rawValue : '';
    if ($uppercase && $resolvedType === 'alphanumeric') {
        $initialString = mb_strtoupper($initialString);
    }

    $pattern = $resolvedType === 'numeric' ? '/[^0-9]/' : '/[^0-9a-zA-Z]/';
    $sanitizedInitial = mb_substr((string) preg_replace($pattern, '', $initialString), 0, $slotCount);
    $chars = preg_split('//u', $sanitizedInitial, -1, PREG_SPLIT_NO_EMPTY) ?: [];

    // Parse separator positions (e.g. 3 or "2,4")
    $separators = [];
    if ($separatorAt !== null && $separatorAt !== '' && $separatorAt !== false) {
        foreach (explode(',', (string) $separatorAt) as $pos) {
            $num = (int) trim($pos);
            if ($num > 0 && $num < $slotCount) {
                $separators[] = $num;
            }
        }
    }

    $sizeConfig = match ($size) {
        'xs' => ['cell' => 'size-8 rounded-md text-xs', 'gap' => 'gap-1.5', 'sep' => 'mx-0.5 text-xs'],
        'sm' => ['cell' => 'size-9 rounded-lg text-sm', 'gap' => 'gap-2', 'sep' => 'mx-0.5 text-sm'],
        'lg' => ['cell' => 'size-12 rounded-lg text-lg', 'gap' => 'gap-2.5', 'sep' => 'mx-1 text-base'],
        default => ['cell' => 'size-10 rounded-lg text-base', 'gap' => 'gap-2', 'sep' => 'mx-0.5 text-sm'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus:bg-card focus:border-danger'
            : 'border border-transparent bg-elevated/70 focus:bg-card focus:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-otp-surface border-danger bg-card focus:border-danger'
            : 'lazy-control lazy-otp-surface bg-card focus:border-accent',
    };
@endphp

<div
    id="{{ $otpId }}"
    data-lazy-otp
    data-length="{{ $slotCount }}"
    data-type="{{ $resolvedType }}"
    @if ($uppercase) data-uppercase="true" @endif
    @if ($disabled) data-disabled="true" @endif
    @if ($readonly) data-readonly="true" @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label
                    for="{{ $otpId }}-slot-1"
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

    <input
        type="hidden"
        @if ($name) name="{{ $name }}" @endif
        value="{{ $sanitizedInitial }}"
        data-lazy-otp-value
        @disabled($disabled)
        {{ $attributes->except(['class', 'id', 'value']) }}
    >

    <div
        role="group"
        @if ($label) aria-label="{{ $label }}" @endif
        class="flex flex-wrap items-center {{ $sizeConfig['gap'] }}"
    >
        @for ($i = 1; $i <= $slotCount; $i++)
            @php
                $char = $chars[$i - 1] ?? '';
            @endphp
            <input
                id="{{ $otpId }}-slot-{{ $i }}"
                type="{{ $mask ? 'password' : 'text' }}"
                inputmode="{{ $resolvedType === 'numeric' ? 'numeric' : 'text' }}"
                autocomplete="{{ $i === 1 ? 'one-time-code' : 'off' }}"
                maxlength="{{ $i === 1 ? $slotCount : 1 }}"
                value="{{ $char }}"
                data-lazy-otp-slot
                data-index="{{ $i - 1 }}"
                aria-label="Digit {{ $i }} of {{ $slotCount }}"
                @if ($autofocus && $i === 1) autofocus @endif
                @if ($isInvalid) aria-invalid="true" @endif
                @disabled($disabled)
                @readonly($readonly)
                @required($required && $i === 1)
                @class([
                    'lazy-otp-cell text-center font-mono font-medium text-primary caret-accent transition-[color,background-color,border-color,box-shadow] duration-150 focus:outline-none',
                    $sizeConfig['cell'],
                    $variantClass,
                    'opacity-55 cursor-not-allowed' => $disabled,
                    'bg-elevated/45' => $readonly && ! $disabled,
                ])
            >

            @if (in_array($i, $separators, true))
                <span class="{{ $sizeConfig['sep'] }} font-mono text-muted select-none" aria-hidden="true">-</span>
            @endif
        @endfor
    </div>

    @if ($resolvedError)
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
