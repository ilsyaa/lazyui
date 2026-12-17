@props([
    'name' => null,
    'id' => null,
    'label' => null,
    'labelTrailing' => null,
    'value' => null,
    'src' => null,
    'nameFallback' => null,
    'size' => 'lg',
    'shape' => 'circle',
    'variant' => 'default',
    'accept' => 'image/png,image/jpeg,image/webp',
    'maxSize' => '2MB',
    'presignUrl' => null,
    'removeName' => null,
    'uploadLabel' => null,
    'uploadingLabel' => 'Uploading...',
    'removeLabel' => 'Remove',
    'hint' => null,
    'error' => null,
    'invalid' => false,
    'disabled' => false,
    'required' => false,
])

@php
    $cleanName = $name ? rtrim((string) $name, '[]') : null;
    $resolvedError = $error;
    if ($resolvedError === null && $cleanName && isset($errors) && $errors->has($cleanName)) {
        $resolvedError = $errors->first($cleanName);
    }

    $isInvalid = $invalid || filled($resolvedError);
    $uploadId = $id ?? $attributes->get('id') ?? uniqid('lazy-avatar-upload-');

    $resolvedSrc = $src ?? $value;
    if ($resolvedSrc === null && filled($presignUrl) && $cleanName) {
        $oldVal = old($cleanName);
        if (is_string($oldVal) && trim($oldVal) !== '') {
            $resolvedSrc = trim($oldVal);
        }
    }
    $hasInitialSrc = filled($resolvedSrc);

    $resolvedInitials = null;
    if (filled($nameFallback)) {
        $parts = preg_split('/\s+/', trim((string) $nameFallback)) ?: [];
        if (count($parts) >= 2) {
            $resolvedInitials = mb_strtoupper(mb_substr($parts[0], 0, 1) . mb_substr(end($parts), 0, 1));
        } elseif (count($parts) === 1 && $parts[0] !== '') {
            $resolvedInitials = mb_strtoupper(mb_substr($parts[0], 0, 2));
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

    $isPresign = filled($presignUrl);
    $isLivewire = ! $isPresign && filled($wireModelProp);
    $isStandard = ! $isPresign && ! $isLivewire;
    $isCompact = $variant === 'compact';

    $resolvedRemoveName = $removeName;
    if ($resolvedRemoveName === null && $isStandard && $cleanName && $hasInitialSrc) {
        $resolvedRemoveName = 'remove_' . $cleanName;
    }

    $sizeConfig = match ($size) {
        'sm' => ['box' => 'size-10 text-xs', 'icon' => 'size-4', 'camera' => 'size-3.5', 'radius' => 'rounded-lg', 'badge' => 'size-5', 'ring' => 'size-6', 'showPct' => false],
        'md' => ['box' => 'size-12 text-sm', 'icon' => 'size-5', 'camera' => 'size-4', 'radius' => 'rounded-xl', 'badge' => 'size-5', 'ring' => 'size-7', 'showPct' => false],
        'xl' => ['box' => 'size-20 text-lg', 'icon' => 'size-7', 'camera' => 'size-5', 'radius' => 'rounded-2xl', 'badge' => 'size-6', 'ring' => 'size-10', 'showPct' => true],
        '2xl' => ['box' => 'size-24 text-xl', 'icon' => 'size-8', 'camera' => 'size-5', 'radius' => 'rounded-3xl', 'badge' => 'size-6', 'ring' => 'size-11', 'showPct' => true],
        default => ['box' => 'size-16 text-base', 'icon' => 'size-6', 'camera' => 'size-4.5', 'radius' => 'rounded-2xl', 'badge' => 'size-5.5', 'ring' => 'size-9', 'showPct' => true],
    };

    $shapeClass = $shape === 'square' ? $sizeConfig['radius'] : 'rounded-full';
    $resolvedUploadLabel = $uploadLabel ?? ($hasInitialSrc ? 'Change' : 'Upload');
    $emptyUploadLabel = $uploadLabel ?? 'Upload';
    $filledUploadLabel = $uploadLabel ?? 'Change';

    $metaParts = [];
    if (filled($accept)) {
        $formattedAccept = collect(explode(',', (string) $accept))
            ->map(fn (string $t): string => strtoupper(ltrim(preg_replace('/^(image|application)\//i', '', trim($t)) ?? '', '.')))
            ->filter()
            ->unique()
            ->implode(', ');
        if ($formattedAccept !== '') {
            $metaParts[] = $formattedAccept;
        }
    }
    if (filled($maxSize)) {
        $metaParts[] = 'Max ' . $maxSize;
    }
    $metaCaption = implode(' · ', $metaParts);
@endphp

<div
    id="{{ $uploadId }}"
    data-lazy-avatar-upload
    @if ($cleanName) data-name="{{ $cleanName }}" @endif
    @if ($accept) data-accept="{{ $accept }}" @endif
    @if ($maxSize) data-max-size="{{ $maxSize }}" @endif
    @if ($isPresign) data-presign-url="{{ $presignUrl }}" @endif
    @if ($isLivewire) data-wire-model="{{ $wireModelProp }}" @endif
    @if ($hasInitialSrc) data-initial-src="{{ $resolvedSrc }}" @endif
    data-upload-label-empty="{{ $emptyUploadLabel }}"
    data-upload-label-filled="{{ $filledUploadLabel }}"
    data-upload-label-loading="{{ $uploadingLabel }}"
    @if ($disabled) data-disabled @endif
    @if ($isInvalid) data-invalid @endif
    {{ $attributes->only('class')->class([$isCompact ? 'inline-flex flex-col' : 'w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-2 flex items-center justify-between gap-2">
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

    <div wire:ignore class="{{ $isCompact ? 'relative inline-flex items-center' : 'relative flex flex-wrap items-center gap-4' }}">
        {{-- Interactive Avatar Frame --}}
        <div class="relative inline-flex shrink-0">
            <button
                type="button"
                data-lazy-avatar-trigger
                aria-label="{{ $resolvedUploadLabel }} avatar"
                @disabled($disabled)
                @class([
                    'group/avatar lazy-avatar-frame relative inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold text-secondary select-none',
                    $sizeConfig['box'],
                    $shapeClass,
                    'cursor-not-allowed opacity-55' => $disabled,
                    'cursor-pointer' => ! $disabled,
                ])
            >
                <img
                    data-lazy-avatar-img
                    src="{{ $hasInitialSrc ? $resolvedSrc : '' }}"
                    alt="{{ $nameFallback ?? $label ?? 'Avatar preview' }}"
                    @if (! $hasInitialSrc) hidden @endif
                    onerror="this.hidden=true; this.nextElementSibling?.removeAttribute('hidden');"
                    class="lazy-avatar-img size-full object-cover"
                />

                <span
                    data-lazy-avatar-fallback
                    @if ($hasInitialSrc) hidden @endif
                    class="flex size-full items-center justify-center leading-none"
                >
                    @if (filled($resolvedInitials))
                        {{ $resolvedInitials }}
                    @else
                        <svg class="{{ $sizeConfig['icon'] }} text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <circle cx="12" cy="8" r="4" />
                            <path d="M5 20a7 7 0 0 1 14 0" />
                        </svg>
                    @endif
                </span>

                {{-- Hover Camera Overlay --}}
                @if (! $disabled)
                    <span
                        data-lazy-avatar-hover
                        aria-hidden="true"
                        class="lazy-avatar-hover pointer-events-none absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0"
                    >
                        <svg class="{{ $sizeConfig['camera'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z" />
                            <circle cx="12" cy="13" r="3" />
                        </svg>
                    </span>
                @endif

                {{-- Upload Progress Overlay --}}
                <span
                    data-lazy-avatar-progress
                    hidden
                    aria-live="polite"
                    class="lazy-avatar-progress absolute inset-0 z-10 flex items-center justify-center bg-black/60 text-white"
                >
                    <span class="relative inline-flex items-center justify-center">
                        <svg
                            data-lazy-avatar-progress-svg
                            data-indeterminate="true"
                            class="lazy-avatar-progress-svg {{ $sizeConfig['ring'] }} -rotate-90"
                            viewBox="0 0 36 36"
                            aria-hidden="true"
                        >
                            <circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-opacity="0.25" stroke-width="3" />
                            <circle
                                data-lazy-avatar-ring
                                cx="18"
                                cy="18"
                                r="14"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="3"
                                stroke-linecap="round"
                                stroke-dasharray="87.96"
                                stroke-dashoffset="64"
                                class="transition-[stroke-dashoffset] duration-150"
                            />
                        </svg>
                        <span
                            data-lazy-avatar-percent
                            @class([
                                'absolute text-[10px] font-semibold tabular-nums leading-none text-white' => $sizeConfig['showPct'],
                                'sr-only' => ! $sizeConfig['showPct'],
                            ])
                        ></span>
                    </span>
                </span>
            </button>

            {{-- Compact Variant Floating Remove Badge --}}
            @if ($isCompact && ! $disabled)
                <button
                    type="button"
                    data-lazy-avatar-remove
                    data-compact-remove
                    @if (! $hasInitialSrc) hidden @endif
                    aria-label="{{ $removeLabel }} avatar"
                    title="{{ $removeLabel }}"
                    class="lazy-surface absolute -top-1 -right-1 z-10 inline-flex {{ $sizeConfig['badge'] }} cursor-pointer items-center justify-center rounded-full bg-card text-muted transition-[color,background-color,transform] duration-150 hover:scale-110 hover:bg-danger hover:text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                >
                    <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                        <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                </button>
            @endif
        </div>

        {{-- Default Variant Action Controls & Meta --}}
        @if (! $isCompact)
            <div class="min-w-0 flex-1 space-y-1.5">
                <div class="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        data-lazy-avatar-trigger
                        data-lazy-avatar-action-btn
                        @disabled($disabled)
                        class="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-elevated px-3 text-xs font-medium whitespace-nowrap text-primary select-none transition-[color,background-color,opacity,transform] duration-150 hover:bg-elevated/80 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-60"
                    >
                        <svg data-lazy-avatar-upload-icon class="size-3.5 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="17 8 12 3 7 8" />
                            <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                        <svg data-lazy-avatar-btn-spinner hidden class="size-3.5 animate-spin text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                            <path d="M12 3a9 9 0 1 0 9 9" />
                        </svg>
                        <span data-lazy-avatar-upload-text>{{ $resolvedUploadLabel }}</span>
                    </button>

                    <button
                        type="button"
                        data-lazy-avatar-remove
                        @if (! $hasInitialSrc) hidden @endif
                        @disabled($disabled)
                        class="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center rounded-lg px-2.5 text-xs font-medium whitespace-nowrap text-muted select-none transition-[color,background-color,opacity,transform] duration-150 hover:bg-danger/10 hover:text-danger active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50"
                    >
                        {{ $removeLabel }}
                    </button>
                </div>

                @if ($metaCaption !== '')
                    <p class="text-xs text-muted">{{ $metaCaption }}</p>
                @endif
            </div>
        @endif

        {{-- Native File Input --}}
        <input
            id="{{ $uploadId }}-input"
            type="file"
            data-lazy-avatar-input
            @if ($isStandard && $cleanName) name="{{ $cleanName }}" @endif
            @if ($accept) accept="{{ $accept }}" @endif
            @if ($isStandard && $required && ! $hasInitialSrc) required @endif
            @disabled($disabled)
            class="sr-only"
        />

        {{-- Presign Mode Hidden Key/URL Input --}}
        @if ($isPresign)
            <input
                type="hidden"
                data-lazy-avatar-hidden
                @if ($cleanName) name="{{ $cleanName }}" @endif
                value="{{ $hasInitialSrc ? $resolvedSrc : '' }}"
                @if ($required) required @endif
            />
        @endif

        {{-- Standard Mode Removal Flag Hidden Input --}}
        @if ($resolvedRemoveName)
            <input
                type="hidden"
                data-lazy-avatar-remove-input
                name="{{ $resolvedRemoveName }}"
                value="0"
            />
        @endif
    </div>

    {{-- Client / Server Error Message --}}
    <p
        data-lazy-avatar-error
        @if (! $resolvedError) hidden @endif
        class="mt-1.5 flex items-center gap-1.5 text-xs text-danger"
    >
        <svg class="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <span data-lazy-avatar-error-text>{{ $resolvedError }}</span>
    </p>

    @if ($hint)
        <p data-lazy-avatar-hint @if ($resolvedError) hidden @endif class="mt-1.5 text-xs text-muted">{{ $hint }}</p>
    @endif
</div>
