@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'placeholder' => 'Type to search...',
    'value' => null,
    'options' => [],
    'size' => 'md',
    'variant' => 'outline',
    'prefix' => null,
    'suffix' => null,
    'kbd' => null,
    'minChars' => 0,
    'openOnFocus' => true,
    'strict' => false,
    'multiple' => false,
    'separator' => ',',
    'allowCustom' => true,
    'highlight' => true,
    'clearable' => false,
    'src' => null,
    'maxRender' => 80,
    'loadingText' => 'Loading options...',
    'emptyText' => 'No suggestions found',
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
    $canAllowCustom = $allowCustom && ! $strict;
    $inputId = $id ?? $attributes->get('id') ?? uniqid('lazy-autocomplete-');

    // Normalize options into uniform [{ value, label, description, icon, image, disabled }]
    $normalizedOptions = [];
    if (is_iterable($options)) {
        $isList = is_array($options) && array_is_list($options);
        foreach ($options as $key => $opt) {
            if (is_array($opt)) {
                $normalizedOptions[] = [
                    'value' => (string) ($opt['value'] ?? $key),
                    'label' => (string) ($opt['label'] ?? $opt['value'] ?? $key),
                    'description' => isset($opt['description']) ? (string) $opt['description'] : null,
                    'icon' => isset($opt['icon']) ? (string) $opt['icon'] : null,
                    'image' => isset($opt['image']) ? (string) $opt['image'] : null,
                    'disabled' => (bool) ($opt['disabled'] ?? false),
                ];
            } elseif (is_object($opt)) {
                $normalizedOptions[] = [
                    'value' => (string) ($opt->value ?? $opt->id ?? $key),
                    'label' => (string) ($opt->label ?? $opt->name ?? $opt->value ?? $key),
                    'description' => isset($opt->description) ? (string) $opt->description : null,
                    'icon' => isset($opt->icon) ? (string) $opt->icon : null,
                    'image' => isset($opt->image) ? (string) $opt->image : null,
                    'disabled' => (bool) ($opt->disabled ?? false),
                ];
            } else {
                $val = $isList ? (string) $opt : (string) $key;
                $normalizedOptions[] = [
                    'value' => $val,
                    'label' => (string) $opt,
                    'description' => null,
                    'icon' => null,
                    'image' => null,
                    'disabled' => false,
                ];
            }
        }
    }

    $optionByValue = [];
    foreach ($normalizedOptions as $opt) {
        $optionByValue[$opt['value']] = $opt;
    }

    // Resolve initial SSR value
    $rawValue = $value;
    if ($rawValue === null && $name && request()->hasSession()) {
        $oldKey = rtrim($name, '[]');
        $oldVal = old($oldKey);
        if ($oldVal !== null) {
            $rawValue = $oldVal;
        }
    }

    $selectedItems = [];
    $initialText = '';

    if ($multiple) {
        $items = is_array($rawValue) ? $rawValue : ($rawValue !== null && $rawValue !== '' ? [$rawValue] : []);
        foreach ($items as $item) {
            if (is_array($item) && array_key_exists('value', $item)) {
                $val = (string) $item['value'];
                $base = $optionByValue[$val] ?? [];
                $selectedItems[] = [
                    'value' => $val,
                    'label' => (string) ($item['label'] ?? $base['label'] ?? $val),
                    'icon' => $item['icon'] ?? $base['icon'] ?? null,
                    'image' => $item['image'] ?? $base['image'] ?? null,
                ];
            } elseif ($item !== null && $item !== '') {
                $val = (string) $item;
                $base = $optionByValue[$val] ?? null;
                $selectedItems[] = $base ? [
                    'value' => $base['value'],
                    'label' => $base['label'],
                    'icon' => $base['icon'],
                    'image' => $base['image'],
                ] : [
                    'value' => $val,
                    'label' => $val,
                    'icon' => null,
                    'image' => null,
                ];
            }
        }
    } elseif ($rawValue !== null && $rawValue !== '' && ! is_array($rawValue)) {
        $initialText = (string) $rawValue;
    } elseif (is_array($rawValue) && array_key_exists('label', $rawValue)) {
        $initialText = (string) $rawValue['label'];
    }

    $inputName = $name ? ($multiple && ! str_ends_with($name, '[]') ? $name.'[]' : $name) : null;

    $sizeConfig = match ($size) {
        'xs' => ['box' => ($multiple ? 'min-h-7 py-0.5' : 'h-7') . ' rounded-md text-xs', 'px' => 'px-2.5', 'gap' => 'gap-1.5', 'icon' => 'size-3.5', 'btn' => 'size-5'],
        'sm' => ['box' => ($multiple ? 'min-h-8 py-1' : 'h-8') . ' rounded-lg text-xs', 'px' => 'px-2.5', 'gap' => 'gap-1.5', 'icon' => 'size-3.5', 'btn' => 'size-5'],
        'lg' => ['box' => ($multiple ? 'min-h-10 py-1' : 'h-10') . ' rounded-lg text-sm', 'px' => 'px-3.5', 'gap' => 'gap-2', 'icon' => 'size-4', 'btn' => 'size-7'],
        default => ['box' => ($multiple ? 'min-h-9 py-1' : 'h-9') . ' rounded-lg text-sm', 'px' => 'px-3', 'gap' => 'gap-2', 'icon' => 'size-4', 'btn' => 'size-6'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-autocomplete-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-autocomplete-surface bg-card focus-within:border-accent',
    };

    $hasSlotOptions = $slot->isNotEmpty();
    $hasInitialContent = $multiple ? ! empty($selectedItems) : $initialText !== '';
    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    data-lazy-autocomplete
    data-min-chars="{{ $minChars }}"
    data-max-render="{{ $maxRender }}"
    @if ($openOnFocus) data-open-on-focus @endif
    @if ($strict) data-strict @endif
    @if ($multiple) data-multiple @endif
    @if ($separator !== null && $separator !== '') data-separator="{{ $separator }}" @endif
    @if ($canAllowCustom) data-allow-custom @endif
    @if ($highlight) data-highlight @endif
    @if ($clearable) data-clearable @endif
    @if ($src) data-src="{{ $src }}" @endif
    @if ($inputName) data-name="{{ $inputName }}" @endif
    @if ($disabled) data-disabled @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label
                    for="{{ $inputId }}"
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

    @if ($multiple)
        <div data-lazy-autocomplete-inputs class="hidden">
            @foreach ($selectedItems as $item)
                <input type="hidden" @if ($inputName) name="{{ $inputName }}" @endif value="{{ $item['value'] }}">
            @endforeach
        </div>

        @if (! empty($selectedItems))
            <script type="application/json" data-lazy-autocomplete-selected>{!! json_encode($selectedItems, $jsonFlags) !!}</script>
        @endif
    @endif

    @if (! $hasSlotOptions && ! empty($normalizedOptions))
        <script type="application/json" data-lazy-autocomplete-options>{!! json_encode($normalizedOptions, $jsonFlags) !!}</script>
    @endif

    {{-- Input Box --}}
    <div
        data-lazy-autocomplete-box
        @class([
            'lazy-autocomplete-box relative flex w-full items-center transition-[color,background-color,border-color,box-shadow] duration-150',
            $sizeConfig['box'],
            $sizeConfig['px'],
            $sizeConfig['gap'],
            $variantClass,
            'cursor-text' => ! $disabled,
            'opacity-55 pointer-events-none' => $disabled,
            'bg-elevated/45' => $readonly && ! $disabled,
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

        <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            @if ($multiple)
                <div data-lazy-autocomplete-chips class="contents">
                    @foreach ($selectedItems as $item)
                        <span class="lazy-autocomplete-chip inline-flex max-w-full items-center gap-1 rounded-md bg-elevated px-1.5 py-0.5 text-xs font-medium text-primary">
                            @if (! empty($item['image']))
                                <img src="{{ $item['image'] }}" alt="" class="size-3.5 shrink-0 rounded-xs object-contain">
                            @elseif (! empty($item['icon']))
                                <span class="inline-flex size-3.5 shrink-0 items-center justify-center text-muted [&>svg]:size-full">{!! $item['icon'] !!}</span>
                            @endif
                            <span class="truncate">{{ $item['label'] }}</span>
                            @if (! $disabled && ! $readonly)
                                <button
                                    type="button"
                                    tabindex="-1"
                                    data-lazy-autocomplete-remove="{{ $item['value'] }}"
                                    aria-label="Remove {{ $item['label'] }}"
                                    class="inline-flex size-3.5 shrink-0 items-center justify-center rounded-xs text-muted transition-colors hover:bg-card hover:text-primary"
                                >
                                    <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M18 6 6 18" />
                                        <path d="m6 6 12 12" />
                                    </svg>
                                </button>
                            @endif
                        </span>
                    @endforeach
                </div>
            @endif

            <input
                type="text"
                id="{{ $inputId }}"
                @if (! $multiple && $inputName) name="{{ $inputName }}" @endif
                @if (! $multiple) value="{{ $initialText }}" @endif
                placeholder="{{ $multiple && ! empty($selectedItems) ? '' : $placeholder }}"
                data-placeholder="{{ $placeholder }}"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded="false"
                aria-controls="{{ $inputId }}-panel"
                autocomplete="off"
                data-lazy-autocomplete-input
                @disabled($disabled)
                @readonly($readonly)
                @required($required && (! $multiple || empty($selectedItems)))
                @if ($isInvalid) aria-invalid="true" @endif
                {{ $attributes->except(['class', 'id', 'value'])->class([
                    'min-w-20 flex-1 bg-transparent text-primary placeholder:text-muted focus:outline-none disabled:cursor-not-allowed',
                ]) }}
            >
        </div>

        <div class="flex shrink-0 items-center gap-1">
            <svg
                data-lazy-autocomplete-loading
                class="hidden {{ $sizeConfig['icon'] }} animate-spin text-muted"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                aria-hidden="true"
            >
                <path d="M12 3a9 9 0 1 0 9 9" />
            </svg>

            @if ($clearable && ! $disabled && ! $readonly)
                <button
                    type="button"
                    tabindex="-1"
                    data-lazy-autocomplete-clear
                    aria-label="Clear"
                    @class([
                        $sizeConfig['btn'],
                        'items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary',
                        'inline-flex' => $hasInitialContent,
                        'hidden' => ! $hasInitialContent,
                    ])
                >
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                    </svg>
                </button>
            @endif

            @if ($kbd)
                <kbd class="inline-flex h-5 items-center rounded bg-elevated px-1.5 font-mono text-[11px] text-muted select-none">
                    {{ $kbd }}
                </kbd>
            @endif

            @if (isset($suffix))
                <span class="shrink-0 select-none text-muted">{{ $suffix }}</span>
            @elseif (filled($suffix))
                <span class="shrink-0 select-none text-muted">{{ $suffix }}</span>
            @endif
        </div>
    </div>

    {{-- Floating Suggestions Panel --}}
    <div
        id="{{ $inputId }}-panel"
        role="listbox"
        @if ($multiple) aria-multiselectable="true" @endif
        data-lazy-autocomplete-panel
        class="lazy-autocomplete-panel lazy-surface fixed z-60 hidden overflow-hidden rounded-xl bg-card text-primary"
    >
        <div data-lazy-scroll data-lazy-autocomplete-list class="max-h-60 overflow-y-auto p-1">
            @if ($hasSlotOptions)
                {{ $slot }}
            @endif
        </div>

        <div data-lazy-autocomplete-loading-state class="hidden flex-col items-center justify-center gap-2 px-3 py-5 text-center text-xs text-muted">
            <svg class="size-4 animate-spin text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M12 3a9 9 0 1 0 9 9" />
            </svg>
            <span>{{ $loadingText }}</span>
        </div>

        <div data-lazy-autocomplete-empty class="hidden px-3 py-5 text-center text-xs text-muted">
            {{ $emptyText }}
        </div>

        <div data-lazy-autocomplete-limit class="hidden border-t border-subtle/60 px-3 py-1.5 text-center text-[11px] text-muted"></div>
    </div>

    @if ($resolvedError)
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
