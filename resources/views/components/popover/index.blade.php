@props([
    'id' => null,
    'title' => null,
    'description' => null,
    'position' => 'bottom',
    'width' => 'w-72',
    'on' => 'click',
    'hover' => false,
    'offset' => 8,
    'arrow' => false,
    'closeButton' => false,
    'closeOutside' => true,
    'closeOnEscape' => true,
    'bare' => false,
])

@php
    $popoverId = $id ?? $attributes->get('id') ?? uniqid('lazy-popover-');
    $triggerMode = $hover ? 'hover' : $on;
    $hasHeader = ! $bare && ($title || $description || $closeButton);
    $hasFooter = ! $bare && isset($footer);
@endphp

<div
    id="{{ $popoverId }}"
    data-lazy-popover
    data-position="{{ $position }}"
    data-trigger="{{ $triggerMode }}"
    data-offset="{{ $offset }}"
    @if ($arrow) data-arrow @endif
    @if ($closeOutside) data-close-outside @endif
    @if (! $closeOnEscape) data-close-escape="false" @endif
    {{ $attributes->only('class')->class(['relative inline-block']) }}
>
    @isset($trigger)
        <div
            data-lazy-popover-trigger
            aria-haspopup="dialog"
            aria-expanded="false"
            aria-controls="{{ $popoverId }}-panel"
            class="inline-flex"
        >
            {{ $trigger }}
        </div>
    @endisset

    <div
        id="{{ $popoverId }}-panel"
        role="dialog"
        data-lazy-popover-panel
        @class([
            'lazy-popover-panel lazy-surface fixed z-60 hidden rounded-xl bg-card text-primary',
            $width,
        ])
    >
        @if ($arrow)
            <span data-lazy-popover-arrow aria-hidden="true" class="lazy-popover-arrow pointer-events-none absolute size-2.5 rotate-45 bg-card"></span>
        @endif

        <div class="relative z-10 flex max-h-[75dvh] flex-col overflow-hidden rounded-xl">
            @if ($hasHeader)
                <div class="flex shrink-0 items-start justify-between gap-3 px-4 pt-3.5 pb-2">
                    <div class="min-w-0">
                        @if ($title)
                            <h3 class="text-sm font-medium text-primary">{{ $title }}</h3>
                        @endif
                        @if ($description)
                            <p class="mt-0.5 text-xs leading-relaxed text-secondary">{{ $description }}</p>
                        @endif
                    </div>

                    @if ($closeButton)
                        <button
                            type="button"
                            data-lazy-popover-close
                            aria-label="Close"
                            class="-mt-0.5 -mr-1 inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-primary"
                        >
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                            </svg>
                        </button>
                    @endif
                </div>
            @endif

            @if ($bare)
                {{ $slot }}
            @else
                <div data-lazy-scroll @class([
                    'min-h-0 flex-1 overflow-y-auto px-4',
                    'pt-3.5' => ! $hasHeader,
                    'pt-1' => $hasHeader,
                    'pb-3.5' => ! $hasFooter,
                    'pb-2' => $hasFooter,
                ])>
                    {{ $slot }}
                </div>
            @endif

            @if ($hasFooter)
                <div class="shrink-0 px-4 pt-2 pb-3.5">
                    {{ $footer }}
                </div>
            @endif
        </div>
    </div>
</div>
