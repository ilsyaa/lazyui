@props([
    'name' => null,
    'id' => null,
    'value' => '1',
    'checked' => false,
    'label' => null,
    'description' => null,
    'error' => null,
    'size' => 'md',
    'align' => 'left',
    'variant' => 'default',
    'invalid' => false,
    'disabled' => false,
    'required' => false,
])

@php
    $resolvedError = $error;
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }

    $isChecked = (bool) $checked;
    if ($name && request()->hasSession()) {
        $oldVal = old($name);
        if ($oldVal !== null) {
            $isChecked = (string) $oldVal === (string) $value || filter_var($oldVal, FILTER_VALIDATE_BOOLEAN);
        }
    }

    $isInvalid = $invalid || filled($resolvedError);
    $isCard = $variant === 'card';
    $isRight = $isCard || $align === 'right' || $align === 'between';
    $inputId = $id ?? $attributes->get('id') ?? uniqid('lazy-switch-');
    $hasLabel = filled($label) || $slot->isNotEmpty();

    $sizeConfig = match ($size) {
        'sm' => ['track' => 'h-4 w-7', 'thumb' => 'size-3', 'shift' => '12px', 'offset' => 'mt-0.5', 'text' => 'text-xs', 'desc' => 'text-xs'],
        'lg' => ['track' => 'h-6 w-11', 'thumb' => 'size-5', 'shift' => '20px', 'offset' => 'mt-0', 'text' => 'text-sm', 'desc' => 'text-xs'],
        default => ['track' => 'h-5 w-9', 'thumb' => 'size-4', 'shift' => '16px', 'offset' => 'mt-0', 'text' => 'text-sm', 'desc' => 'text-xs'],
    };
@endphp

<div {{ $attributes->only('class')->class(['lazy-switch-wrapper']) }}>
    <label
        for="{{ $inputId }}"
        @class([
            'group relative flex select-none',
            'items-start gap-3' => ! $isCard && ! $isRight,
            'items-start justify-between gap-4' => ! $isCard && $isRight,
            'lazy-control lazy-switch-card items-start justify-between gap-4 rounded-xl bg-card p-3.5 transition-[background-color,border-color,box-shadow] duration-150' => $isCard,
            'cursor-pointer' => ! $disabled,
            'cursor-not-allowed opacity-55' => $disabled,
            'border-danger' => $isCard && $isInvalid,
        ])
    >
        @if ($isRight && ($hasLabel || $description || isset($icon)))
            <div class="flex min-w-0 flex-1 items-start gap-3">
                @isset($icon)
                    <span class="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-primary [&>svg]:size-4">
                        {{ $icon }}
                    </span>
                @endisset

                <div class="min-w-0 flex-1">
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
                </div>
            </div>
        @endif

        <span class="relative {{ $sizeConfig['offset'] }} inline-flex shrink-0 items-center">
            <input
                type="checkbox"
                role="switch"
                id="{{ $inputId }}"
                @if ($name) name="{{ $name }}" @endif
                value="{{ $value }}"
                @checked($isChecked)
                @disabled($disabled)
                @required($required)
                @if ($isInvalid) aria-invalid="true" @endif
                {{ $attributes->except(['class', 'id'])->class([
                    'lazy-switch-input peer sr-only',
                ]) }}
            >

            <span
                aria-hidden="true"
                style="--switch-shift: {{ $sizeConfig['shift'] }};"
                @class([
                    'lazy-switch-track inline-flex shrink-0 items-center rounded-full p-0.5 transition-[background-color,border-color,box-shadow] duration-150',
                    $sizeConfig['track'],
                    'border-danger' => $isInvalid,
                ])
            >
                <span class="lazy-switch-thumb {{ $sizeConfig['thumb'] }} rounded-full shadow-xs"></span>
            </span>
        </span>

        @if (! $isRight && ($hasLabel || $description))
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
        <p class="mt-1.5 flex items-center gap-1.5 text-xs text-danger">
            <svg class="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4" />
                <path d="M12 16h.01" />
            </svg>
            <span>{{ $resolvedError }}</span>
        </p>
    @endif
</div>
