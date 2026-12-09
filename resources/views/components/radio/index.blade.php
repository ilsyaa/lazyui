@aware([
    'name' => null,
    'size' => 'md',
    'variant' => 'default',
    'disabled' => false,
])

@props([
    'name' => null,
    'id' => null,
    'value' => '',
    'checked' => false,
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
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }

    $isChecked = (bool) $checked;
    if ($name && request()->hasSession()) {
        $oldVal = old($name);
        if ($oldVal !== null) {
            $isChecked = (string) $oldVal === (string) $value;
        }
    }

    $isInvalid = $invalid || filled($resolvedError);
    $isCard = $variant === 'card';
    $isSegmented = $variant === 'segmented';
    $inputId = $id ?? $attributes->get('id') ?? uniqid('lazy-radio-');
    $hasLabel = filled($label) || $slot->isNotEmpty();

    $sizeConfig = match ($size) {
        'sm' => ['circle' => 'size-4', 'dot' => 'size-1.5', 'offset' => 'mt-0.5', 'text' => 'text-xs', 'desc' => 'text-xs', 'seg' => 'h-7 px-2.5 text-xs'],
        'lg' => ['circle' => 'size-5', 'dot' => 'size-2', 'offset' => 'mt-0', 'text' => 'text-sm', 'desc' => 'text-xs', 'seg' => 'h-9 px-4 text-sm'],
        default => ['circle' => 'size-[18px]', 'dot' => 'size-2', 'offset' => 'mt-px', 'text' => 'text-sm', 'desc' => 'text-xs', 'seg' => 'h-8 px-3 text-xs'],
    };
@endphp

<div {{ $attributes->only('class')->class(['lazy-radio-wrapper', 'flex-1' => $isSegmented]) }}>
    @if ($isSegmented)
        <label
            for="{{ $inputId }}"
            @class([
                'lazy-radio-segmented group relative flex w-full items-center justify-center gap-1.5 rounded-md font-medium select-none transition-[color,background-color,box-shadow] duration-150',
                $sizeConfig['seg'],
                'cursor-pointer text-secondary hover:text-primary' => ! $disabled,
                'cursor-not-allowed opacity-55 text-muted' => $disabled,
            ])
        >
            <input
                type="radio"
                id="{{ $inputId }}"
                @if ($name) name="{{ $name }}" @endif
                value="{{ $value }}"
                @checked($isChecked)
                @disabled($disabled)
                @required($required)
                @if ($isInvalid) aria-invalid="true" @endif
                {{ $attributes->except(['class', 'id'])->class(['lazy-radio-input peer sr-only']) }}
            >
            @isset($icon)
                <span class="inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
            @endisset
            <span class="truncate">{{ $label ?? $slot }}</span>
        </label>
    @else
    <label
        for="{{ $inputId }}"
        @class([
            'group relative flex select-none',
            'items-start gap-2.5' => ! $isCard,
            'lazy-control lazy-radio-card items-start justify-between gap-3 rounded-xl bg-card p-3.5 transition-[background-color,border-color,box-shadow] duration-150' => $isCard,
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
                    <div class="flex items-center justify-between gap-2">
                        @if ($hasLabel)
                            <span class="block font-medium text-primary {{ $sizeConfig['text'] }}">
                                {{ $label ?? $slot }}
                                @if ($required)
                                    <span class="text-danger" aria-hidden="true">*</span>
                                @endif
                            </span>
                        @endif

                        @isset($trailing)
                            <span class="shrink-0 text-xs font-medium text-secondary">{{ $trailing }}</span>
                        @endisset
                    </div>

                    @if ($description)
                        <span class="mt-0.5 block leading-relaxed text-secondary {{ $sizeConfig['desc'] }}">
                            {{ $description }}
                        </span>
                    @endif
                </div>
            </div>
        @endif

        <span class="relative {{ $sizeConfig['offset'] }} inline-flex shrink-0 items-center justify-center">
            <input
                type="radio"
                id="{{ $inputId }}"
                @if ($name) name="{{ $name }}" @endif
                value="{{ $value }}"
                @checked($isChecked)
                @disabled($disabled)
                @required($required)
                @if ($isInvalid) aria-invalid="true" @endif
                {{ $attributes->except(['class', 'id'])->class([
                    'lazy-radio-input peer sr-only',
                ]) }}
            >

            <span
                aria-hidden="true"
                @class([
                    'lazy-control lazy-radio-circle inline-flex items-center justify-center rounded-full transition-[background-color,border-color,box-shadow,transform] duration-150 group-active:scale-[0.94]',
                    $sizeConfig['circle'],
                    'border-danger' => $isInvalid,
                ])
            >
                <span class="lazy-radio-dot {{ $sizeConfig['dot'] }} rounded-full bg-accent-foreground"></span>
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
    @endif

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
