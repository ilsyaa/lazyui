@props([
    'id',
    'title' => null,
    'description' => null,
    'side' => 'right',
    'size' => 'sm',
    'variant' => 'floating',
    'backdrop' => 'dim',
    'closeButton' => true,
    'closeOutside' => true,
    'closeOnEscape' => true,
    'lockScroll' => true,
])

@php
    $isHorizontal = in_array($side, ['left', 'right'], true);
    $isFloating = $variant === 'floating' && $size !== 'full';

    $sizeClass = match ($size) {
        'xs' => $isHorizontal ? 'w-72 max-w-[88vw]' : 'h-56 max-h-[85dvh]',
        'sm' => $isHorizontal ? 'w-80 max-w-[90vw]' : 'h-72 max-h-[85dvh]',
        'md' => $isHorizontal ? 'w-96 max-w-[92vw]' : 'h-96 max-h-[85dvh]',
        'lg' => $isHorizontal ? 'w-lg max-w-[94vw]' : 'h-[32rem] max-h-[90dvh]',
        'xl' => $isHorizontal ? 'w-xl max-w-[96vw]' : 'h-[40rem] max-h-[92dvh]',
        'full' => $isHorizontal ? 'w-screen max-w-none' : 'h-dvh max-h-none',
        default => $isHorizontal ? 'w-80 max-w-[90vw]' : 'h-72 max-h-[85dvh]',
    };

    $positionClass = match ($side) {
        'left' => $isFloating
            ? 'mr-auto h-dvh max-h-none rounded-r-2xl sm:m-3 sm:mr-auto sm:h-[calc(100dvh-1.5rem)] sm:rounded-2xl'
            : 'mr-auto h-dvh max-h-none rounded-r-2xl',
        'top' => $isFloating
            ? 'mb-auto w-screen max-w-none rounded-b-2xl sm:mx-auto sm:mt-3 sm:w-[calc(100vw-1.5rem)] sm:rounded-2xl'
            : 'mb-auto w-screen max-w-none rounded-b-2xl',
        'bottom' => $isFloating
            ? 'mt-auto w-screen max-w-none rounded-t-2xl sm:mx-auto sm:mb-3 sm:w-[calc(100vw-1.5rem)] sm:rounded-2xl'
            : 'mt-auto w-screen max-w-none rounded-t-2xl',
        default => $isFloating
            ? 'ml-auto h-dvh max-h-none rounded-l-2xl sm:m-3 sm:ml-auto sm:h-[calc(100dvh-1.5rem)] sm:rounded-2xl'
            : 'ml-auto h-dvh max-h-none rounded-l-2xl',
    };
@endphp

<dialog
    id="{{ $id }}"
    data-lazy-sheet
    data-side="{{ $side }}"
    data-backdrop="{{ $backdrop }}"
    @if ($closeOutside) data-close-outside @endif
    @if (! $closeOnEscape) data-close-escape="false" @endif
    @if (! $lockScroll) data-lock-scroll="false" @endif
    @if ($title) aria-labelledby="{{ $id }}-title" @else aria-label="{{ $attributes->get('aria-label', 'Sheet') }}" @endif
    {{ $attributes->class([
        'lazy-sheet lazy-surface fixed inset-0 m-0 border-0 bg-sidebar p-0 text-primary',
        $positionClass,
        $sizeClass,
    ]) }}
>
    <div class="flex h-full flex-col">
        @if ($title || isset($header) || $closeButton)
            <div class="flex shrink-0 items-start justify-between gap-3 px-6 pt-5 pb-4">
                @isset($header)
                    <div class="min-w-0 flex-1">{{ $header }}</div>
                @else
                    <div class="flex min-w-0 items-start gap-3">
                        @isset($icon)
                            <span class="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-primary [&>svg]:size-4">
                                {{ $icon }}
                            </span>
                        @endisset

                        @if ($title || $description)
                            <div class="min-w-0">
                                @if ($title)
                                    <h2 id="{{ $id }}-title" class="text-base font-medium text-primary">{{ $title }}</h2>
                                @endif
                                @if ($description)
                                    <p class="mt-0.5 text-xs leading-relaxed text-secondary">{{ $description }}</p>
                                @endif
                            </div>
                        @endif
                    </div>
                @endisset

                @if ($closeButton)
                    <button
                        type="button"
                        data-lazy-sheet-close
                        autofocus
                        aria-label="Close"
                        class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-secondary transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                @endif
            </div>
        @endif

        <div data-lazy-scroll class="min-h-0 flex-1 overflow-y-auto px-6 py-2">
            {{ $slot }}
        </div>

        @isset($footer)
            <div class="shrink-0 bg-sidebar px-6 py-4">
                {{ $footer }}
            </div>
        @endisset
    </div>
</dialog>
