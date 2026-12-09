@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'hint' => null,
    'error' => null,
    'min' => 0,
    'max' => 100,
    'step' => 1,
    'value' => null,
    'range' => false,
    'showValue' => true,
    'prefix' => '',
    'suffix' => '',
    'tooltip' => true,
    'marks' => false,
    'size' => 'md',
    'invalid' => false,
    'disabled' => false,
])

@php
    $resolvedError = $error;
    $cleanName = $name ? rtrim($name, '[]') : null;
    if ($resolvedError === null && $cleanName && isset($errors) && $errors->has($cleanName)) {
        $resolvedError = $errors->first($cleanName);
    }

    $isInvalid = $invalid || filled($resolvedError);
    $sliderId = $id ?? $attributes->get('id') ?? uniqid('lazy-slider-');

    $minNum = (float) $min;
    $maxNum = max($minNum + 0.0001, (float) $max);
    $stepNum = max(0.0001, (float) $step);

    $rawValue = $value;
    if ($rawValue === null && $cleanName && request()->hasSession()) {
        $oldVal = old($cleanName);
        if ($oldVal !== null) {
            $rawValue = $oldVal;
        }
    }

    $clampVal = static fn (float $v): float => min($maxNum, max($minNum, $v));

    if ($range) {
        if (is_array($rawValue)) {
            $v1 = (float) ($rawValue['min'] ?? $rawValue[0] ?? $minNum);
            $v2 = (float) ($rawValue['max'] ?? $rawValue[1] ?? $maxNum);
        } else {
            $span = $maxNum - $minNum;
            $v1 = $minNum + $span * 0.25;
            $v2 = $minNum + $span * 0.75;
        }
        $valStart = $clampVal(min($v1, $v2));
        $valEnd = $clampVal(max($v1, $v2));
        $initialValues = [$valStart, $valEnd];
    } else {
        $v = is_numeric($rawValue) ? (float) $rawValue : $minNum + ($maxNum - $minNum) * 0.5;
        $initialValues = [$clampVal($v)];
    }

    $toPct = static fn (float $v): float => (($v - $minNum) / ($maxNum - $minNum)) * 100;
    $fillLeft = $range ? $toPct($initialValues[0]) : 0;
    $fillWidth = $range ? ($toPct($initialValues[1]) - $toPct($initialValues[0])) : $toPct($initialValues[0]);

    $formatVal = static function (float $v) use ($prefix, $suffix): string {
        $num = fmod($v, 1.0) === 0.0 ? (string) (int) $v : rtrim(rtrim(number_format($v, 4, '.', ''), '0'), '.');
        return $prefix . $num . $suffix;
    };

    $readoutText = $range
        ? $formatVal($initialValues[0]) . ' – ' . $formatVal($initialValues[1])
        : $formatVal($initialValues[0]);

    $resolvedMarks = [];
    if ($marks === true) {
        for ($i = 0; $i <= 4; $i++) {
            $mv = $minNum + (($maxNum - $minNum) * $i) / 4;
            $resolvedMarks[] = ['value' => $mv, 'label' => $formatVal($mv)];
        }
    } elseif (is_array($marks)) {
        foreach ($marks as $k => $m) {
            if (is_array($m)) {
                $resolvedMarks[] = ['value' => (float) ($m['value'] ?? 0), 'label' => (string) ($m['label'] ?? $m['value'] ?? '')];
            } elseif (is_numeric($k) && is_numeric($m)) {
                $resolvedMarks[] = ['value' => (float) $m, 'label' => $formatVal((float) $m)];
            } else {
                $resolvedMarks[] = ['value' => (float) $k, 'label' => (string) $m];
            }
        }
    }

    $sizeConfig = match ($size) {
        'sm' => ['track' => 'h-1', 'thumb' => 'size-3.5', 'wrap' => 'h-5'],
        'lg' => ['track' => 'h-2', 'thumb' => 'size-5', 'wrap' => 'h-7'],
        default => ['track' => 'h-1.5', 'thumb' => 'size-4', 'wrap' => 'h-6'],
    };

    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    id="{{ $sliderId }}"
    data-lazy-slider
    data-min="{{ $minNum }}"
    data-max="{{ $maxNum }}"
    data-step="{{ $stepNum }}"
    data-prefix="{{ $prefix }}"
    data-suffix="{{ $suffix }}"
    @if ($range) data-range @endif
    @if ($tooltip) data-tooltip @endif
    @if ($disabled) data-disabled @endif
    @if ($isInvalid) data-invalid @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || $showValue)
        <div class="mb-2 flex items-center justify-between gap-2">
            @if ($label)
                <span class="text-xs font-medium text-primary">{{ $label }}</span>
            @endif

            @if ($showValue)
                <span
                    data-lazy-slider-readout
                    class="ml-auto font-mono text-xs font-medium tabular-nums text-secondary"
                >{{ $readoutText }}</span>
            @endif
        </div>
    @endif

    <div data-lazy-slider-inputs class="hidden">
        @if ($range)
            <input type="hidden" @if ($cleanName) name="{{ $cleanName }}[min]" @endif value="{{ $initialValues[0] }}" data-lazy-slider-input="0" @disabled($disabled)>
            <input type="hidden" @if ($cleanName) name="{{ $cleanName }}[max]" @endif value="{{ $initialValues[1] }}" data-lazy-slider-input="1" @disabled($disabled)>
        @else
            <input type="hidden" @if ($cleanName) name="{{ $cleanName }}" @endif value="{{ $initialValues[0] }}" data-lazy-slider-input="0" @disabled($disabled)>
        @endif
    </div>

    <script type="application/json" data-lazy-slider-initial>@json($initialValues, $jsonFlags)</script>

    <div
        data-lazy-slider-track
        @class([
            'lazy-slider-track relative flex w-full items-center select-none touch-none',
            $sizeConfig['wrap'],
            'cursor-not-allowed opacity-50' => $disabled,
            'cursor-pointer' => ! $disabled,
        ])
    >
        {{-- Background Rail --}}
        <div class="relative w-full overflow-hidden rounded-full bg-elevated {{ $sizeConfig['track'] }}">
            <div
                data-lazy-slider-fill
                class="lazy-slider-fill absolute inset-y-0 rounded-full"
                style="left: {{ $fillLeft }}%; width: {{ $fillWidth }}%;"
            ></div>
        </div>

        {{-- Primary Thumb (or Min Thumb) --}}
        <button
            type="button"
            role="slider"
            tabindex="{{ $disabled ? '-1' : '0' }}"
            aria-label="{{ $range ? ($label ? $label . ' minimum' : 'Minimum value') : ($label ?: 'Slider') }}"
            aria-valuemin="{{ $minNum }}"
            aria-valuemax="{{ $maxNum }}"
            aria-valuenow="{{ $initialValues[0] }}"
            @disabled($disabled)
            data-lazy-slider-thumb="0"
            @class([
                'lazy-slider-thumb group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-100 focus:outline-none',
                $sizeConfig['thumb'],
                'cursor-not-allowed' => $disabled,
                'cursor-grab active:cursor-grabbing hover:scale-110' => ! $disabled,
            ])
            style="left: {{ $toPct($initialValues[0]) }}%;"
        >
            @if ($tooltip)
                <span data-lazy-slider-tip="0" class="lazy-slider-tip pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums opacity-0 transition-opacity duration-150">
                    {{ $formatVal($initialValues[0]) }}
                </span>
            @endif
        </button>

        {{-- Second Thumb (Range Mode) --}}
        @if ($range)
            <button
                type="button"
                role="slider"
                tabindex="{{ $disabled ? '-1' : '0' }}"
                aria-label="{{ $label ? $label . ' maximum' : 'Maximum value' }}"
                aria-valuemin="{{ $minNum }}"
                aria-valuemax="{{ $maxNum }}"
                aria-valuenow="{{ $initialValues[1] }}"
                @disabled($disabled)
                data-lazy-slider-thumb="1"
                @class([
                    'lazy-slider-thumb group absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform duration-100 focus:outline-none',
                    $sizeConfig['thumb'],
                    'cursor-not-allowed' => $disabled,
                    'cursor-grab active:cursor-grabbing hover:scale-110' => ! $disabled,
                ])
                style="left: {{ $toPct($initialValues[1]) }}%;"
            >
                @if ($tooltip)
                    <span data-lazy-slider-tip="1" class="lazy-slider-tip pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums opacity-0 transition-opacity duration-150">
                        {{ $formatVal($initialValues[1]) }}
                    </span>
                @endif
            </button>
        @endif
    </div>

    @if ($resolvedMarks !== [])
        <div class="relative mt-1.5 h-4 w-full select-none">
            @foreach ($resolvedMarks as $mark)
                @php
                    $pct = $toPct($clampVal($mark['value']));
                @endphp
                <span
                    class="absolute top-0 -translate-x-1/2 text-[11px] tabular-nums text-muted"
                    style="left: {{ $pct }}%;"
                >{{ $mark['label'] }}</span>
            @endforeach
        </div>
    @endif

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
