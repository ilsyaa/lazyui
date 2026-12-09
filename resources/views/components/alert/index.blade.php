@props([
    'id' => null,
    'variant' => 'default',
    'title' => null,
    'description' => null,
    'confirmText' => null,
    'cancelText' => null,
    'persistent' => false,
    'open' => false,
])

@php
    $alertId = $id ?? $attributes->get('id') ?? uniqid('lazy-alert-');
    $resolvedVariant = in_array($variant, ['default', 'info', 'success', 'warning', 'danger'], true)
        ? $variant
        : 'default';

    $iconBadgeClass = match ($resolvedVariant) {
        'danger' => 'bg-danger/15 text-danger ring-1 ring-danger/30',
        'warning' => 'bg-warning/15 text-warning ring-1 ring-warning/30',
        'success' => 'bg-success/15 text-success ring-1 ring-success/30',
        'info' => 'bg-info/15 text-info ring-1 ring-info/30',
        default => 'border border-subtle bg-elevated/60 text-primary',
    };

    $confirmBtnClass = match ($resolvedVariant) {
        'danger' => 'bg-danger text-white hover:bg-danger/90',
        'warning' => 'bg-warning text-white hover:bg-warning/90',
        'success' => 'bg-success text-white hover:bg-success/90',
        'info' => 'bg-info text-white hover:bg-info/90',
        default => 'bg-accent text-accent-foreground hover:opacity-90',
    };

    $hasCustomActions = isset($actions) || trim($slot) !== '';
@endphp

@isset($trigger)
    <span data-lazy-alert-open="{{ $alertId }}" class="inline-flex">
        {{ $trigger }}
    </span>
@endisset

<dialog
    id="{{ $alertId }}"
    data-lazy-alert
    data-variant="{{ $resolvedVariant }}"
    @if ($persistent) data-persistent @endif
    @if ($open) data-auto-open @endif
    aria-modal="true"
    @if ($title) aria-labelledby="{{ $alertId }}-title" @endif
    @if ($description) aria-describedby="{{ $alertId }}-desc" @endif
    {{ $attributes->only('class')->class(['lazy-alert bg-transparent p-0 text-primary outline-none']) }}
>
    <div class="lazy-alert-card lazy-surface relative w-full overflow-hidden rounded-2xl bg-card px-6 pt-6 pb-5 text-center" data-variant="{{ $resolvedVariant }}">
        {{-- Mobile top handle --}}
        <span class="mx-auto mb-4 block h-1 w-8 rounded-full bg-subtle/80 sm:hidden" aria-hidden="true"></span>

        {{-- Subtle semantic top ambient tint --}}
        @if ($resolvedVariant !== 'default')
            <div class="lazy-alert-tint pointer-events-none absolute inset-x-0 top-0 h-28" aria-hidden="true"></div>
        @endif

        {{-- Hero Icon --}}
        <div data-lazy-alert-icon class="relative mx-auto mb-4 flex size-12 items-center justify-center rounded-full {{ $iconBadgeClass }}">
            @isset($icon)
                <span class="inline-flex size-5 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
            @elseif ($resolvedVariant === 'danger')
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 6.5v7" />
                    <circle cx="12" cy="17.25" r="1.1" fill="currentColor" stroke="none" />
                </svg>
            @elseif ($resolvedVariant === 'warning')
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                    <path d="M12 9v4" />
                    <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
                </svg>
            @elseif ($resolvedVariant === 'success')
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                </svg>
            @elseif ($resolvedVariant === 'info')
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 11v6" />
                    <circle cx="12" cy="7.25" r="1.1" fill="currentColor" stroke="none" />
                </svg>
            @else
                <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 11v6" />
                    <circle cx="12" cy="7.25" r="1" fill="currentColor" stroke="none" />
                </svg>
            @endisset
        </div>

        {{-- Title & Description --}}
        @if ($title)
            <h3 id="{{ $alertId }}-title" class="relative text-base font-medium tracking-tight text-primary">
                {{ $title }}
            </h3>
        @endif

        @if ($description)
            <p id="{{ $alertId }}-desc" class="relative mx-auto mt-1.5 max-w-[32ch] text-xs leading-relaxed text-muted">
                {{ $description }}
            </p>
        @endif

        {{-- Unified Card Footer Actions --}}
        @if ($hasCustomActions)
            <div class="relative mt-5 flex flex-col gap-2">
                @isset($actions)
                    {{ $actions }}
                @else
                    {{ $slot }}
                @endisset

                @if ($cancelText)
                    <button
                        type="button"
                        data-lazy-alert-close
                        class="mt-0.5 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-medium text-muted transition-colors hover:bg-elevated/70 hover:text-primary"
                    >
                        {{ $cancelText }}
                    </button>
                @endif
            </div>
        @elseif ($confirmText && $cancelText)
            <div class="relative mt-6 grid grid-cols-2 gap-2.5">
                <button
                    type="button"
                    data-lazy-alert-close
                    class="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border border-subtle/80 bg-elevated/50 px-4 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
                >
                    {{ $cancelText }}
                </button>
                <button
                    type="button"
                    data-lazy-alert-confirm
                    class="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-medium transition-colors {{ $confirmBtnClass }}"
                >
                    {{ $confirmText }}
                </button>
            </div>
        @elseif ($confirmText)
            <div class="relative mt-6">
                <button
                    type="button"
                    data-lazy-alert-confirm
                    class="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl px-4 text-xs font-medium transition-colors {{ $confirmBtnClass }}"
                >
                    {{ $confirmText }}
                </button>
            </div>
        @elseif ($cancelText)
            <div class="relative mt-6">
                <button
                    type="button"
                    data-lazy-alert-close
                    class="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-xl border border-subtle/80 bg-elevated/50 px-4 text-xs font-medium text-primary transition-colors hover:bg-elevated"
                >
                    {{ $cancelText }}
                </button>
            </div>
        @endif
    </div>
</dialog>
