@props([
    'name' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'orientation' => 'vertical',
    'size' => 'md',
    'variant' => 'default',
    'disabled' => false,
    'required' => false,
])

@php
    $resolvedError = $error;
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }

    $isSegmented = $variant === 'segmented';

    $layoutClass = $isSegmented
        ? 'inline-flex w-full sm:w-auto items-center gap-1 rounded-lg bg-elevated/70 p-1'
        : match ($orientation) {
            'horizontal' => 'flex flex-wrap items-start gap-x-6 gap-y-2.5',
            'grid' => 'grid gap-2.5 sm:grid-cols-2',
            default => 'flex flex-col gap-2.5',
        };
@endphp

<fieldset {{ $attributes->class(['w-full']) }} @disabled($disabled)>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-2 flex items-center justify-between gap-2">
            @if ($label)
                <legend class="text-xs font-medium text-primary">
                    {{ $label }}
                    @if ($required)
                        <span class="text-danger" aria-hidden="true">*</span>
                    @endif
                </legend>
            @endif

            @if (isset($labelTrailing))
                <div class="text-xs text-muted">{{ $labelTrailing }}</div>
            @elseif (filled($labelTrailing))
                <span class="text-xs text-muted">{{ $labelTrailing }}</span>
            @endif
        </div>
    @endif

    <div class="{{ $layoutClass }}">
        {{ $slot }}
    </div>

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
</fieldset>
