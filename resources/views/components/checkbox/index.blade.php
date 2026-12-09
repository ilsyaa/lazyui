@props([
    'name' => null,
    'id' => null,
    'value' => '1',
    'checked' => false,
    'indeterminate' => false,
    'label' => null,
    'description' => null,
    'error' => null,
    'size' => 'md',
    'variant' => 'default',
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

    $isChecked = (bool) $checked;
    if ($cleanName && request()->hasSession()) {
        $oldVal = old($cleanName);
        if (is_array($oldVal)) {
            $isChecked = in_array((string) $value, array_map('strval', $oldVal), true);
        } elseif ($oldVal !== null) {
            $isChecked = (string) $oldVal === (string) $value || filter_var($oldVal, FILTER_VALIDATE_BOOLEAN);
        }
    }

    $isInvalid = $invalid || filled($resolvedError);
    $isCard = $variant === 'card';
    $inputId = $id ?? $attributes->get('id') ?? uniqid('lazy-checkbox-');
    $hasLabel = filled($label) || $slot->isNotEmpty();

    $sizeConfig = match ($size) {
        'sm' => ['box' => 'size-4 rounded-[5px]', 'icon' => 'size-2.5', 'text' => 'text-xs', 'desc' => 'text-xs'],
        'lg' => ['box' => 'size-5 rounded-md', 'icon' => 'size-3.5', 'text' => 'text-sm', 'desc' => 'text-xs'],
        default => ['box' => 'size-[18px] rounded-md', 'icon' => 'size-3', 'text' => 'text-sm', 'desc' => 'text-xs'],
    };
@endphp

<div {{ $attributes->only('class')->class(['lazy-checkbox-wrapper']) }}>
    <label
        for="{{ $inputId }}"
        @class([
            'group relative flex select-none',
            'items-start gap-2.5' => ! $isCard,
            'lazy-control lazy-checkbox-card items-start justify-between gap-3 rounded-xl bg-card p-3.5 transition-[background-color,border-color,box-shadow] duration-150' => $isCard,
            'cursor-pointer' => ! $disabled,
            'cursor-not-allowed opacity-55' => $disabled,
            'border-danger' => $isCard && $isInvalid,
        ])
    >
        @if ($isCard)
            <div class="flex min-w-0 flex-1 items-start gap-3">
                @isset($icon)
                    <span class="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-primary [&>svg]:size-4">
                        {{ $icon }}
                    </span>
                @endisset

                <div class="min-w-0 flex-1">
                    @if ($hasLabel)
                        <span class="block font-medium text-primary {{ $sizeConfig['text'] }}">
                            {{ $label ?? $slot }}
                            @if ($required)
                                <span class="text-danger" aria-hidden="true">*</span>
                            @endif
                        </span>
                    @endif
                    @if ($description)
                        <span class="mt-0.5 block leading-relaxed text-secondary {{ $sizeConfig['desc'] }}">
                            {{ $description }}
                        </span>
                    @endif
                </div>
            </div>
        @endif

        <span class="relative mt-0.5 inline-flex shrink-0 items-center justify-center">
            <input
                type="checkbox"
                id="{{ $inputId }}"
                @if ($name) name="{{ $name }}" @endif
                value="{{ $value }}"
                @checked($isChecked)
                @disabled($disabled)
                @required($required)
                @if ($indeterminate) data-indeterminate="true" @endif
                @if ($isInvalid) aria-invalid="true" @endif
                {{ $attributes->except(['class', 'id'])->class([
                    'lazy-checkbox-input peer sr-only',
                ]) }}
            >

            <span
                aria-hidden="true"
                @class([
                    'lazy-control lazy-checkbox-box inline-flex items-center justify-center transition-[background-color,border-color,box-shadow,transform] duration-150 group-active:scale-[0.94]',
                    $sizeConfig['box'],
                    'border-danger' => $isInvalid,
                ])
            >
                {{-- Checkmark icon --}}
                <svg
                    class="lazy-checkbox-check {{ $sizeConfig['icon'] }} text-accent-foreground"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.75"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <path d="M20 6 9 17l-5-5" />
                </svg>

                {{-- Indeterminate minus icon --}}
                <svg
                    class="lazy-checkbox-indeterminate {{ $sizeConfig['icon'] }} text-accent-foreground"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2.75"
                    stroke-linecap="round"
                >
                    <path d="M5 12h14" />
                </svg>
            </span>
        </span>

        @if (! $isCard && ($hasLabel || $description))
            <span class="min-w-0 flex-1">
                @if ($hasLabel)
                    <span class="block leading-5 font-medium text-primary {{ $sizeConfig['text'] }}">
                        {{ $label ?? $slot }}
                        @if ($required)
                            <span class="text-danger" aria-hidden="true">*</span>
                        @endif
                    </span>
                @endif

                @if ($description)
                    <span class="mt-0.5 block leading-relaxed text-secondary {{ $sizeConfig['desc'] }}">
                        {{ $description }}
                    </span>
                @endif
            </span>
        @endif
    </label>

    @if ($resolvedError)
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @endif
</div>
