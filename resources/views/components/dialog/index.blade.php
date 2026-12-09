@props([
    'id',
    'title' => null,
    'description' => null,
    'size' => 'md',
    'position' => 'center',
    'backdrop' => 'dim',
    'bare' => false,
    'closeButton' => true,
    'closeOutside' => true,
    'closeOnEscape' => true,
    'lockScroll' => true,
])

@php
    $isFull = $size === 'full';
    $hasHeader = ! $bare && ($title || $description || isset($header) || isset($icon));
    $hasFooter = ! $bare && isset($footer);

    $sizeClass = match ($size) {
        'xs' => 'max-w-sm',
        'sm' => 'max-w-md',
        'lg' => 'max-w-2xl',
        'xl' => 'max-w-4xl',
        'full' => 'h-[calc(100dvh-2rem)] max-w-none',
        default => 'max-w-lg',
    };

    $positionClass = match ($position) {
        'top' => 'mx-auto mt-12 mb-auto',
        default => 'm-auto',
    };
@endphp

<dialog
    id="{{ $id }}"
    data-lazy-dialog
    data-position="{{ $position }}"
    data-backdrop="{{ $backdrop }}"
    @if ($closeOutside) data-close-outside @endif
    @if (! $closeOnEscape) data-close-escape="false" @endif
    @if (! $lockScroll) data-lock-scroll="false" @endif
    @if ($title) aria-labelledby="{{ $id }}-title" @else aria-label="{{ $attributes->get('aria-label', 'Dialog') }}" @endif
    {{ $attributes->class([
        'lazy-dialog lazy-surface fixed inset-0 w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border-0 bg-card p-0 text-primary',
        $positionClass,
        $sizeClass,
    ]) }}
>
    <div @class(['relative flex flex-col', 'h-full' => $isFull, 'max-h-[85dvh]' => ! $isFull])>
        @if ($hasHeader)
            <div class="flex shrink-0 items-start justify-between gap-4 px-6 pt-6 pb-4">
                @isset($header)
                    <div class="min-w-0 flex-1">{{ $header }}</div>
                @else
                    <div class="flex min-w-0 items-start gap-3.5">
                        @isset($icon)
                            <span class="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-primary [&>svg]:size-4">
                                {{ $icon }}
                            </span>
                        @endisset

                        @if ($title || $description)
                            <div class="min-w-0">
                                @if ($title)
                                    <h2 id="{{ $id }}-title" class="text-base font-medium leading-6 text-primary">{{ $title }}</h2>
                                @endif
                                @if ($description)
                                    <p class="mt-1 text-sm leading-relaxed text-secondary">{{ $description }}</p>
                                @endif
                            </div>
                        @endif
                    </div>
                @endisset

                @if ($closeButton)
                    <button
                        type="button"
                        data-lazy-dialog-close
                        aria-label="Close"
                        class="-mt-1 -mr-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-elevated hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                @endif
            </div>
        @elseif ($closeButton)
            <button
                type="button"
                data-lazy-dialog-close
                aria-label="Close"
                class="absolute top-3.5 right-3.5 z-10 inline-flex size-8 items-center justify-center rounded-lg bg-card/80 text-muted backdrop-blur-sm transition-colors duration-150 hover:bg-elevated hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
                <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                </svg>
            </button>
        @endif

        @if ($bare)
            {{ $slot }}
        @else
            <div data-lazy-scroll @class([
                'min-h-0 flex-1 overflow-y-auto px-6',
                'pt-6' => ! $hasHeader,
                'pt-2' => $hasHeader,
                'pb-4' => $hasFooter,
                'pb-6' => ! $hasFooter,
            ])>
                {{ $slot }}
            </div>
        @endif

        @if ($hasFooter)
            <div class="shrink-0 px-6 pt-3 pb-6">
                {{ $footer }}
            </div>
        @endif
    </div>
</dialog>
