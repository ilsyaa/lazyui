@props([
    'name' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'orientation' => 'vertical',
    'required' => false,
])

@php
    $resolvedError = $error;
    $cleanName = $name ? rtrim($name, '[]') : null;
    if ($resolvedError === null && $cleanName && isset($errors) && $errors->has($cleanName)) {
        $resolvedError = $errors->first($cleanName);
    }

    $layoutClass = match ($orientation) {
        'horizontal' => 'flex flex-wrap items-start gap-x-6 gap-y-2.5',
        'grid' => 'grid gap-2.5 sm:grid-cols-2',
        default => 'flex flex-col gap-2.5',
    };
@endphp

<fieldset {{ $attributes->class(['w-full']) }}>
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
        <p class="mt-1.5 text-xs text-danger">{{ $resolvedError }}</p>
    @elseif ($hint)
        <p class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</fieldset>
