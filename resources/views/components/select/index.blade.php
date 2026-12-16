@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'placeholder' => 'Select an option...',
    'options' => [],
    'value' => null,
    'size' => 'md',
    'variant' => 'outline',
    'native' => false,
    'searchable' => false,
    'searchPlaceholder' => 'Search...',
    'multiple' => false,
    'maxTags' => 3,
    'clearable' => false,
    'src' => null,
    'loadingText' => 'Loading options...',
    'emptyText' => 'No results found',
    'maxRender' => 100,
    'invalid' => false,
    'disabled' => false,
    'required' => false,
])

@php
    $resolvedError = $error;
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }

    $isInvalid = $invalid || filled($resolvedError);
    $isSearchable = $searchable || filled($src);
    $selectId = $id ?? $attributes->get('id') ?? uniqid('lazy-select-');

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

    // Resolve initial SSR value (explicit value prop or Laravel old() when session active)
    $rawValue = $value;
    if ($rawValue === null && $name && request()->hasSession()) {
        $oldKey = rtrim($name, '[]');
        $oldVal = old($oldKey);
        if ($oldVal !== null) {
            $rawValue = $oldVal;
        }
    }

    // Normalize SSR selected items (supports scalar IDs AND labeled arrays for remote `src`)
    $selectedItems = [];
    if ($multiple) {
        $items = is_array($rawValue) ? $rawValue : ($rawValue !== null && $rawValue !== '' ? [$rawValue] : []);
        foreach ($items as $item) {
            if (is_array($item) && array_key_exists('value', $item)) {
                $val = (string) $item['value'];
                $base = $optionByValue[$val] ?? [];
                $selectedItems[] = [
                    'value' => $val,
                    'label' => (string) ($item['label'] ?? $base['label'] ?? $val),
                    'description' => $item['description'] ?? $base['description'] ?? null,
                    'icon' => $item['icon'] ?? $base['icon'] ?? null,
                    'image' => $item['image'] ?? $base['image'] ?? null,
                ];
            } elseif ($item !== null && $item !== '') {
                $val = (string) $item;
                $base = $optionByValue[$val] ?? null;
                $selectedItems[] = $base ? [
                    'value' => $base['value'],
                    'label' => $base['label'],
                    'description' => $base['description'],
                    'icon' => $base['icon'],
                    'image' => $base['image'],
                ] : [
                    'value' => $val,
                    'label' => $val,
                    'description' => null,
                    'icon' => null,
                    'image' => null,
                ];
            }
        }
    } elseif ($rawValue !== null && $rawValue !== '') {
        if (is_array($rawValue) && array_key_exists('value', $rawValue)) {
            $val = (string) $rawValue['value'];
            $base = $optionByValue[$val] ?? [];
            $selectedItems[] = [
                'value' => $val,
                'label' => (string) ($rawValue['label'] ?? $base['label'] ?? $val),
                'description' => $rawValue['description'] ?? $base['description'] ?? null,
                'icon' => $rawValue['icon'] ?? $base['icon'] ?? null,
                'image' => $rawValue['image'] ?? $base['image'] ?? null,
            ];
        } elseif (! is_array($rawValue)) {
            $val = (string) $rawValue;
            $base = $optionByValue[$val] ?? null;
            $selectedItems[] = $base ? [
                'value' => $base['value'],
                'label' => $base['label'],
                'description' => $base['description'],
                'icon' => $base['icon'],
                'image' => $base['image'],
            ] : [
                'value' => $val,
                'label' => $val,
                'description' => null,
                'icon' => null,
                'image' => null,
            ];
        }
    }

    $selectedValues = array_column($selectedItems, 'value');
    $inputName = $name ? ($multiple && ! str_ends_with($name, '[]') ? $name.'[]' : $name) : null;

    $sizeConfig = match ($size) {
        'xs' => ['box' => 'min-h-7 rounded-md text-xs', 'px' => 'px-2.5', 'py' => 'py-1', 'icon' => 'size-3.5'],
        'sm' => ['box' => 'min-h-8 rounded-lg text-xs', 'px' => 'px-2.5', 'py' => 'py-1', 'icon' => 'size-3.5'],
        'lg' => ['box' => 'min-h-10 rounded-lg text-sm', 'px' => 'px-3.5', 'py' => 'py-1.5', 'icon' => 'size-4'],
        default => ['box' => 'min-h-9 rounded-lg text-sm', 'px' => 'px-3', 'py' => 'py-1.5', 'icon' => 'size-4'],
    };

    $variantClass = match ($variant) {
        'filled' => $isInvalid
            ? 'border border-danger bg-elevated/70 focus-within:bg-card focus-within:border-danger'
            : 'border border-transparent bg-elevated/70 focus-within:bg-card focus-within:border-accent',
        default => $isInvalid
            ? 'lazy-control lazy-select-surface border-danger bg-card focus-within:border-danger'
            : 'lazy-control lazy-select-surface bg-card focus-within:border-accent',
    };

    $hasSlotOptions = $slot->isNotEmpty();
    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    @if (! $native)
        data-lazy-select
        data-placeholder="{{ $placeholder }}"
        data-max-tags="{{ $maxTags }}"
        data-max-render="{{ $maxRender }}"
        @if ($multiple) data-multiple @endif
        @if ($isSearchable) data-searchable @endif
        @if ($clearable) data-clearable @endif
        @if ($src) data-src="{{ $src }}" @endif
        @if ($inputName) data-name="{{ $inputName }}" @endif
        @if ($disabled) data-disabled @endif
    @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label
                    for="{{ $selectId }}"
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

    @if ($native)
        <div
            @class([
                'lazy-select-box relative flex w-full items-center transition-[color,background-color,border-color,box-shadow] duration-150',
                $sizeConfig['box'],
                $variantClass,
                'opacity-55 pointer-events-none' => $disabled,
            ])
        >
            <select
                id="{{ $selectId }}"
                @if ($inputName) name="{{ $inputName }}" @endif
                @if ($multiple) multiple @endif
                @disabled($disabled)
                @required($required)
                @if ($isInvalid) aria-invalid="true" @endif
                {{ $attributes->except(['class', 'id'])->class([
                    'lazy-select-native w-full appearance-none bg-transparent pr-8 text-primary focus:outline-none disabled:cursor-not-allowed',
                    $sizeConfig['px'],
                    $sizeConfig['py'],
                ]) }}
            >
                @if ($placeholder && ! $multiple)
                    <option value="" @selected(empty($selectedValues))>{{ $placeholder }}</option>
                @endif

                @foreach ($normalizedOptions as $opt)
                    <option
                        value="{{ $opt['value'] }}"
                        @selected(in_array($opt['value'], $selectedValues, true))
                        @disabled($opt['disabled'])
                    >
                        {{ $opt['label'] }}
                    </option>
                @endforeach

                {{ $slot }}
            </select>

            @if (! $multiple)
                <span class="pointer-events-none absolute right-2.5 flex items-center text-muted" aria-hidden="true">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </span>
            @endif
        </div>
    @else
        {{-- SSR Hidden Inputs for standard HTML forms & Livewire wire:model --}}
        <div data-lazy-select-inputs class="hidden">
            @if ($multiple)
                @foreach ($selectedItems as $item)
                    <input type="hidden" @if ($inputName) name="{{ $inputName }}" @endif value="{{ $item['value'] }}">
                @endforeach
            @else
                <input
                    type="hidden"
                    @if ($inputName) name="{{ $inputName }}" @endif
                    value="{{ $selectedItems[0]['value'] ?? '' }}"
                    {{ $attributes->except(['class', 'id']) }}
                >
            @endif
        </div>

        @if (! $hasSlotOptions && ! empty($normalizedOptions))
            <script type="application/json" data-lazy-select-options>{!! json_encode($normalizedOptions, $jsonFlags) !!}</script>
        @endif

        @if (! empty($selectedItems))
            <script type="application/json" data-lazy-select-selected>{!! json_encode($selectedItems, $jsonFlags) !!}</script>
        @endif

        {{-- Trigger Control --}}
        <div
            id="{{ $selectId }}"
            role="combobox"
            tabindex="{{ $disabled ? '-1' : '0' }}"
            aria-haspopup="listbox"
            aria-expanded="false"
            aria-controls="{{ $selectId }}-panel"
            @if ($isInvalid) aria-invalid="true" @endif
            @if ($disabled) aria-disabled="true" @endif
            data-lazy-select-trigger
            @class([
                'lazy-select-box lazy-select-trigger relative flex w-full cursor-pointer items-center justify-between gap-2 select-none transition-[color,background-color,border-color,box-shadow] duration-150 focus:outline-none',
                $sizeConfig['box'],
                $sizeConfig['px'],
                $sizeConfig['py'],
                $variantClass,
                'opacity-55 pointer-events-none' => $disabled,
            ])
        >
            <div data-lazy-select-display class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                @if ($multiple)
                    @if (empty($selectedItems))
                        <span class="truncate text-muted">{{ $placeholder }}</span>
                    @else
                        @foreach (array_slice($selectedItems, 0, $maxTags) as $item)
                            <span class="lazy-select-chip inline-flex max-w-full items-center gap-1 rounded-md bg-elevated px-1.5 py-0.5 text-xs font-medium text-primary">
                                @if (! empty($item['image']))
                                    <img src="{{ $item['image'] }}" alt="" class="size-3.5 shrink-0 rounded-xs object-contain">
                                @elseif (! empty($item['icon']))
                                    <span class="inline-flex size-3.5 shrink-0 items-center justify-center text-muted [&>svg]:size-full">{!! $item['icon'] !!}</span>
                                @endif
                                <span class="truncate">{{ $item['label'] }}</span>
                                <button
                                    type="button"
                                    tabindex="-1"
                                    data-lazy-select-remove="{{ $item['value'] }}"
                                    aria-label="Remove {{ $item['label'] }}"
                                    class="inline-flex size-3.5 shrink-0 items-center justify-center rounded-xs text-muted transition-colors hover:bg-card hover:text-primary"
                                >
                                    <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                        <path d="M18 6 6 18" />
                                        <path d="m6 6 12 12" />
                                    </svg>
                                </button>
                            </span>
                        @endforeach

                        @if (count($selectedItems) > $maxTags)
                            <span class="inline-flex items-center rounded-md bg-elevated/70 px-1.5 py-0.5 text-xs font-medium text-secondary">
                                +{{ count($selectedItems) - $maxTags }} more
                            </span>
                        @endif
                    @endif
                @else
                    @if (! empty($selectedItems))
                        @php $current = $selectedItems[0]; @endphp
                        <span class="flex min-w-0 items-center gap-2 text-primary">
                            @if (! empty($current['image']))
                                <img src="{{ $current['image'] }}" alt="" class="size-4 shrink-0 rounded-xs object-contain">
                            @elseif (! empty($current['icon']))
                                <span class="inline-flex size-4 shrink-0 items-center justify-center text-muted [&>svg]:size-full">{!! $current['icon'] !!}</span>
                            @endif
                            <span class="truncate">{{ $current['label'] }}</span>
                        </span>
                    @else
                        <span class="truncate text-muted">{{ $placeholder }}</span>
                    @endif
                @endif
            </div>

            <div class="flex shrink-0 items-center gap-1">
                @if ($clearable && ! $disabled)
                    <button
                        type="button"
                        tabindex="-1"
                        data-lazy-select-clear
                        aria-label="Clear selection"
                        @class([
                            'size-5 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary',
                            'inline-flex' => ! empty($selectedItems),
                            'hidden' => empty($selectedItems),
                        ])
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                @endif

                <span data-lazy-select-chevron class="inline-flex items-center text-muted transition-transform duration-150" aria-hidden="true">
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m6 9 6 6 6-6" />
                    </svg>
                </span>
            </div>
        </div>

        {{-- Floating Dropdown Panel --}}
        <div
            id="{{ $selectId }}-panel"
            role="listbox"
            @if ($multiple) aria-multiselectable="true" @endif
            data-lazy-select-panel
            class="lazy-select-panel lazy-surface fixed z-60 hidden overflow-hidden rounded-xl bg-card text-primary"
        >
            @if ($isSearchable)
                <div class="p-1.5 pb-1">
                    <div class="lazy-select-search-box flex h-8.5 items-center gap-2 rounded-lg border border-subtle/70 bg-elevated/60 px-2.5 transition-[border-color,background-color,box-shadow] duration-150">
                        <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="8" />
                            <path d="m21 21-4.3-4.3" />
                        </svg>
                        <input
                            type="search"
                            data-lazy-select-search
                            placeholder="{{ $searchPlaceholder }}"
                            autocomplete="off"
                            class="h-full min-w-0 flex-1 bg-transparent text-[13px] text-primary placeholder:text-muted focus:outline-none"
                        >
                        <button
                            type="button"
                            data-lazy-select-search-clear
                            tabindex="-1"
                            aria-label="Clear search"
                            class="hidden size-5 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-card hover:text-primary"
                        >
                            <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                            </svg>
                        </button>
                        <svg
                            data-lazy-select-loading
                            class="hidden size-3.5 shrink-0 animate-spin text-muted"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                            stroke-linecap="round"
                            aria-hidden="true"
                        >
                            <path d="M12 3a9 9 0 1 0 9 9" />
                        </svg>
                    </div>
                </div>
            @endif

            <div data-lazy-scroll data-lazy-select-list class="max-h-60 overflow-y-auto p-1">
                @if ($hasSlotOptions)
                    {{ $slot }}
                @endif
            </div>

            <div data-lazy-select-loading-state class="hidden flex-col items-center justify-center gap-2 px-3 py-5 text-center text-xs text-muted">
                <svg class="size-4 animate-spin text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M12 3a9 9 0 1 0 9 9" />
                </svg>
                <span>{{ $loadingText }}</span>
            </div>

            <div data-lazy-select-empty class="hidden px-3 py-5 text-center text-xs text-muted">
                {{ $emptyText }}
            </div>

            <div data-lazy-select-limit class="hidden border-t border-subtle/60 px-3 py-1.5 text-center text-[11px] text-muted"></div>
        </div>
    @endif

    @if ($resolvedError)
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
