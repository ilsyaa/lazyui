@props([
    'variant' => 'default',
    'appearance' => 'surface',
    'title' => null,
    'description' => null,
    'icon' => true,
    'dismissible' => false,
    'compact' => false,
])

@php
    $resolvedVariant = in_array($variant, ['default', 'info', 'success', 'warning', 'danger'], true)
        ? $variant
        : 'default';

    $resolvedAppearance = in_array($appearance, ['surface', 'outline', 'bar'], true)
        ? $appearance
        : 'surface';

    $containerClass = match ($resolvedAppearance) {
        'outline' => match ($resolvedVariant) {
            'info' => 'border border-info/35 bg-transparent text-primary',
            'success' => 'border border-success/35 bg-transparent text-primary',
            'warning' => 'border border-warning/35 bg-transparent text-primary',
            'danger' => 'border border-danger/35 bg-transparent text-primary',
            default => 'border border-subtle bg-transparent text-primary',
        },
        'bar' => match ($resolvedVariant) {
            'info' => 'lazy-surface border-l-2 border-l-info bg-card text-primary',
            'success' => 'lazy-surface border-l-2 border-l-success bg-card text-primary',
            'warning' => 'lazy-surface border-l-2 border-l-warning bg-card text-primary',
            'danger' => 'lazy-surface border-l-2 border-l-danger bg-card text-primary',
            default => 'lazy-surface border-l-2 border-l-accent bg-card text-primary',
        },
        default => 'lazy-surface bg-card text-primary',
    };

    $iconBadgeClass = match ($resolvedVariant) {
        'info' => 'bg-info/12 text-info ring-1 ring-info/25',
        'success' => 'bg-success/12 text-success ring-1 ring-success/25',
        'warning' => 'bg-warning/12 text-warning ring-1 ring-warning/25',
        'danger' => 'bg-danger/12 text-danger ring-1 ring-danger/25',
        default => 'bg-elevated text-primary ring-1 ring-subtle',
    };

    $hasCustomIcon = is_object($icon) && $icon instanceof \Illuminate\View\ComponentSlot;
    $role = in_array($resolvedVariant, ['danger', 'warning'], true) ? 'alert' : 'note';
@endphp

<div
    role="{{ $role }}"
    data-lazy-callout
    data-variant="{{ $resolvedVariant }}"
    data-appearance="{{ $resolvedAppearance }}"
    {{ $attributes->class([
        'relative rounded-xl text-sm',
        $compact ? 'p-3' : 'p-4',
        $containerClass,
    ]) }}
>
    <div class="flex items-start gap-3">
        @if ($hasCustomIcon || $icon !== false)
            <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg [&>svg]:size-4 {{ $iconBadgeClass }}" aria-hidden="true">
                @if ($hasCustomIcon)
                    {{ $icon }}
                @elseif ($resolvedVariant === 'success')
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 6 9 17l-5-5" />
                    </svg>
                @elseif ($resolvedVariant === 'warning')
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                        <path d="M12 9v4" />
                        <circle cx="12" cy="17" r="0.75" fill="currentColor" stroke="none" />
                    </svg>
                @elseif ($resolvedVariant === 'danger')
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 8v4" />
                        <circle cx="12" cy="16" r="0.75" fill="currentColor" stroke="none" />
                    </svg>
                @else
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 11v5" />
                        <circle cx="12" cy="8" r="0.75" fill="currentColor" stroke="none" />
                    </svg>
                @endif
            </span>
        @endif

        <div class="min-w-0 flex-1 space-y-0.5 pt-0.5">
            @if ($title)
                <p class="text-sm font-medium leading-5 text-primary">{{ $title }}</p>
            @endif

            @if ($description)
                <p class="text-xs leading-relaxed text-secondary">{{ $description }}</p>
            @endif

            @if ($slot->isNotEmpty())
                <div class="text-xs leading-relaxed text-secondary">
                    {{ $slot }}
                </div>
            @endif

            @isset($actions)
                <div class="flex flex-wrap items-center gap-2 pt-2">
                    {{ $actions }}
                </div>
            @endisset
        </div>

        @if ($dismissible)
            <button
                type="button"
                onclick="this.closest('[data-lazy-callout]')?.remove()"
                aria-label="Dismiss"
                class="-mt-0.5 -mr-0.5 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-primary"
            >
                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18" />
                    <path d="m6 6 12 12" />
                </svg>
            </button>
        @endif
    </div>
</div>
