@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'multiple' => false,
    'accept' => null,
    'maxSize' => null,
    'maxFiles' => null,
    'reorderable' => false,
    'existing' => [],
    'baseUrl' => null,
    'presignUrl' => null,
    'placeholder' => null,
    'hint' => null,
    'error' => null,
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
    $uploadId = $id ?? $attributes->get('id') ?? uniqid('lazy-fileupload-');
    $inputName = $cleanName ? ($multiple ? $cleanName . '[]' : $cleanName) : null;
    $resolvedBaseUrl = $baseUrl ? rtrim((string) $baseUrl, '/') : '';

    $existingList = is_string($existing) ? [$existing] : (is_iterable($existing) ? $existing : []);
    $normalizedExisting = [];
    foreach ($existingList as $item) {
        if (is_string($item) && trim($item) !== '') {
            $normalizedExisting[] = trim($item);
        } elseif (is_array($item)) {
            $val = (string) ($item['key'] ?? ($item['url'] ?? ''));
            if ($val !== '') {
                $normalizedExisting[] = $val;
            }
        }
    }

    $wireAttributes = $attributes->whereStartsWith('wire:');
    $wireModelProp = null;
    foreach ($wireAttributes->getAttributes() as $attrKey => $attrVal) {
        if (str_starts_with($attrKey, 'wire:model')) {
            $wireModelProp = (string) $attrVal;
            break;
        }
    }

    $jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT;
@endphp

<div
    id="{{ $uploadId }}"
    data-lazy-fileupload
    @if ($cleanName) data-name="{{ $cleanName }}" @endif
    @if ($multiple) data-multiple @endif
    @if ($accept) data-accept="{{ $accept }}" @endif
    @if ($maxSize) data-max-size="{{ $maxSize }}" @endif
    @if ($maxFiles) data-max-files="{{ $maxFiles }}" @endif
    @if ($reorderable) data-reorderable @endif
    @if ($resolvedBaseUrl !== '') data-base-url="{{ $resolvedBaseUrl }}" @endif
    @if ($presignUrl) data-presign-url="{{ $presignUrl }}" @endif
    @if ($placeholder) data-placeholder="{{ $placeholder }}" @endif
    @if ($wireModelProp) data-wire-model="{{ $wireModelProp }}" @endif
    @if ($disabled) data-disabled @endif
    @if ($isInvalid) data-invalid @endif
    {{ $attributes->only('class')->class(['w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label for="{{ $uploadId }}-input" class="text-xs font-medium text-primary">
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

    @if ($normalizedExisting !== [])
        <script type="application/json" data-lazy-fileupload-existing>@json($normalizedExisting, $jsonFlags)</script>
    @endif

    <div wire:ignore class="lazy-filepond-wrap">
        <input
            id="{{ $uploadId }}-input"
            type="file"
            data-lazy-fileupload-input
            @if ($inputName) name="{{ $inputName }}" @endif
            @if ($multiple) multiple @endif
            @if ($accept) accept="{{ $accept }}" @endif
            @if ($required && $normalizedExisting === []) required @endif
            @disabled($disabled)
        >
    </div>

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
