@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'placeholder' => null,
    'mode' => 'single',
    'value' => null,
    'min' => null,
    'max' => null,
    'disabledDates' => [],
    'disableWeekends' => false,
    'presets' => false,
    'locale' => 'en-US',
    'time' => false,
    'timeFormat' => '24h',
    'timeStep' => 1,
    'size' => 'md',
    'variant' => 'outline',
    'clearable' => false,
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
    $pickerId = $id ?? $attributes->get('id') ?? uniqid('lazy-datepicker-');

    $resolvedPlaceholder = $placeholder ?? match ($mode) {
        'range' => 'Select date range...',
        'multiple' => 'Select dates...',
        default => 'Select date...',
    };

    // Resolve initial SSR value (explicit prop or old())
    $rawValue = $value;
    if ($rawValue === null && $cleanName && request()->hasSession()) {
        $oldVal = old($cleanName);
        if ($oldVal !== null) {
            $rawValue = $oldVal;
        }
    }

    $initialDates = [];
    if ($mode === 'range' && is_array($rawValue)) {
        $start = $rawValue['start'] ?? ($rawValue[0] ?? null);
        $end = $rawValue['end'] ?? ($rawValue[1] ?? null);
        if ($start) {
            $initialDates[] = (string) $start;
        }
        if ($end) {
            $initialDates[] = (string) $end;
        }
    } elseif ($mode === 'multiple') {
        $items = is_array($rawValue) ? $rawValue : ($rawValue ? [$rawValue] : []);
        foreach ($items as $item) {
            if ($item) {
                $initialDates[] = (string) $item;
            }
        }
    } elseif (is_string($rawValue) && $rawValue !== '') {
        $initialDates[] = $rawValue;
    }

    // Format initial SSR display text
    $resolvedTimeFormat = $timeFormat === '12h' ? '12h' : '24h';
    $resolvedTimeStep = max(1, min(60, (int) $timeStep));
    $formatIso = static function (string $iso) use ($time, $resolvedTimeFormat): string {
        if ($time && preg_match('/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/', trim($iso), $m)) {
            $ts = strtotime($m[1]);
            $dateStr = $ts ? date('d M Y', $ts) : $m[1];
            $h = (int) $m[2];
            $min = (int) $m[3];
            if ($resolvedTimeFormat === '12h') {
                $period = $h >= 12 ? 'PM' : 'AM';
                $h12 = $h % 12 ?: 12;
                return sprintf('%s, %02d:%02d %s', $dateStr, $h12, $min, $period);
            }
            return sprintf('%s, %02d:%02d', $dateStr, $h, $min);
        }
        $ts = strtotime($iso);
        return $ts ? date('d M Y', $ts) : $iso;
    };

    $displayText = '';
    if ($mode === 'range' && count($initialDates) >= 2) {
        $displayText = $formatIso($initialDates[0]) . ' – ' . $formatIso($initialDates[1]);
    } elseif ($mode === 'range' && count($initialDates) === 1) {
        $displayText = $formatIso($initialDates[0]) . ' – ...';
    } elseif ($mode === 'multiple' && count($initialDates) > 0) {
        $displayText = count($initialDates) === 1
            ? $formatIso($initialDates[0])
            : count($initialDates) . ' dates selected';
    } elseif (count($initialDates) === 1) {
        $displayText = $formatIso($initialDates[0]);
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
            ? 'lazy-control lazy-datepicker-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-datepicker-surface bg-card focus-within:border-accent',
    };

    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    data-lazy-datepicker
    data-mode="{{ $mode }}"
    data-locale="{{ $locale }}"
    data-placeholder="{{ $resolvedPlaceholder }}"
    @if ($min) data-min="{{ $min }}" @endif
    @if ($max) data-max="{{ $max }}" @endif
    @if ($disableWeekends) data-disable-weekends @endif
    @if ($time) data-time data-time-format="{{ $resolvedTimeFormat }}" data-time-step="{{ $resolvedTimeStep }}" @endif
    @if ($presets) data-presets @endif
    @if ($clearable) data-clearable @endif
    @if ($cleanName) data-name="{{ $cleanName }}" @endif
    @if ($disabled) data-disabled @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label for="{{ $pickerId }}" class="text-xs font-medium text-primary">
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

    {{-- SSR Hidden Inputs --}}
    <div data-lazy-datepicker-inputs class="hidden">
        @if ($mode === 'range')
            <input type="hidden" @if ($cleanName) name="{{ $cleanName }}[start]" @endif value="{{ $initialDates[0] ?? '' }}">
            <input type="hidden" @if ($cleanName) name="{{ $cleanName }}[end]" @endif value="{{ $initialDates[1] ?? '' }}">
        @elseif ($mode === 'multiple')
            @foreach ($initialDates as $d)
                <input type="hidden" @if ($cleanName) name="{{ $cleanName }}[]" @endif value="{{ $d }}">
            @endforeach
        @else
            <input
                type="hidden"
                @if ($cleanName) name="{{ $cleanName }}" @endif
                value="{{ $initialDates[0] ?? '' }}"
                {{ $attributes->except(['class', 'id', 'value']) }}
            >
        @endif
    </div>

    @if (! empty($initialDates))
        <script type="application/json" data-lazy-datepicker-value>{!! json_encode($initialDates, $jsonFlags) !!}</script>
    @endif

    @if (! empty($disabledDates))
        <script type="application/json" data-lazy-datepicker-disabled>{!! json_encode(array_values($disabledDates), $jsonFlags) !!}</script>
    @endif

    {{-- Trigger Control --}}
    <div
        id="{{ $pickerId }}"
        role="combobox"
        tabindex="{{ $disabled ? '-1' : '0' }}"
        aria-haspopup="dialog"
        aria-expanded="false"
        aria-controls="{{ $pickerId }}-panel"
        @if ($isInvalid) aria-invalid="true" @endif
        @if ($disabled) aria-disabled="true" @endif
        data-lazy-datepicker-trigger
        @class([
            'lazy-datepicker-box lazy-datepicker-trigger relative flex w-full cursor-pointer items-center justify-between gap-2 select-none transition-[color,background-color,border-color,box-shadow] duration-150 focus:outline-none',
            $sizeConfig['box'],
            $sizeConfig['px'],
            $variantClass,
            'opacity-55 pointer-events-none' => $disabled,
        ])
    >
        <div class="flex min-w-0 flex-1 items-center gap-2">
            <svg class="{{ $sizeConfig['icon'] }} shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect width="18" height="18" x="3" y="4" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>

            <span
                data-lazy-datepicker-display
                @class([
                    'truncate',
                    'text-primary' => $displayText !== '',
                    'text-muted' => $displayText === '',
                ])
            >{{ $displayText !== '' ? $displayText : $resolvedPlaceholder }}</span>
        </div>

        @if ($clearable && ! $disabled)
            <button
                type="button"
                tabindex="-1"
                data-lazy-datepicker-clear
                aria-label="Clear date"
                @class([
                    'size-5 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary',
                    'inline-flex' => $displayText !== '',
                    'hidden' => $displayText === '',
                ])
            >
                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                </svg>
            </button>
        @endif
    </div>

    {{-- Floating Calendar Panel --}}
    <div
        id="{{ $pickerId }}-panel"
        role="dialog"
        aria-label="Choose date"
        data-lazy-datepicker-panel
        class="lazy-datepicker-panel lazy-surface fixed z-60 hidden overflow-hidden rounded-xl bg-card text-primary"
    ></div>

    @if ($resolvedError)
        <p class="mt-1.5 flex items-center gap-1.5 text-xs text-danger">
            <svg class="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4" />
                <path d="M12 16h.01" />
            </svg>
            <span>{{ $resolvedError }}</span>
        </p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
