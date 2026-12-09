@props([
    'href' => null,
    'navigate' => false,
    'variant' => 'default',
    'description' => null,
    'kbd' => null,
    'shortcut' => null,
    'checked' => null,
    'keepOpen' => false,
    'disabled' => false,
])

@php
    $isDanger = $variant === 'danger';
    $hasCheckSlot = $checked !== null;
    $resolvedKbd = $kbd ?? $shortcut;

    $classes = [
        'lazy-context-menu-item group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors duration-100 focus:outline-none',
        'cursor-not-allowed opacity-45' => $disabled,
        'cursor-pointer text-danger hover:bg-danger/10 focus:bg-danger/10' => ! $disabled && $isDanger,
        'cursor-pointer text-primary hover:bg-elevated/75 focus:bg-elevated/75' => ! $disabled && ! $isDanger,
    ];
@endphp

@if ($href && ! $disabled)
    <a
        href="{{ $href }}"
        @if ($navigate) wire:navigate @endif
        role="menuitem"
        tabindex="-1"
        data-lazy-context-menu-item
        @if ($keepOpen) data-keep-open @endif
        {{ $attributes->class($classes) }}
    >
        @if ($hasCheckSlot)
            <span class="inline-flex size-3.5 shrink-0 items-center justify-center text-primary">
                @if ($checked)
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                    </svg>
                @endif
            </span>
        @elseif (isset($icon))
            <span @class([
                'inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-full',
                'text-danger' => $isDanger,
                'text-muted group-hover:text-primary' => ! $isDanger,
            ])>
                {{ $icon }}
            </span>
        @endif

        <span class="min-w-0 flex-1">
            <span class="block truncate font-normal">{{ $slot }}</span>
            @if ($description)
                <span class="mt-0.5 block truncate text-xs text-muted">{{ $description }}</span>
            @endif
        </span>

        @if ($resolvedKbd)
            <kbd class="ml-auto inline-flex h-4.5 shrink-0 items-center rounded bg-elevated px-1 font-mono text-[10px] text-muted select-none">
                {{ $resolvedKbd }}
            </kbd>
        @endif
    </a>
@else
    <button
        type="button"
        role="{{ $hasCheckSlot ? 'menuitemcheckbox' : 'menuitem' }}"
        @if ($hasCheckSlot) aria-checked="{{ $checked ? 'true' : 'false' }}" @endif
        tabindex="-1"
        data-lazy-context-menu-item
        @if ($keepOpen) data-keep-open @endif
        @disabled($disabled)
        @if ($disabled) aria-disabled="true" @endif
        {{ $attributes->class($classes) }}
    >
        @if ($hasCheckSlot)
            <span class="inline-flex size-3.5 shrink-0 items-center justify-center text-primary">
                @if ($checked)
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M20 6 9 17l-5-5" />
                    </svg>
                @endif
            </span>
        @elseif (isset($icon))
            <span @class([
                'inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-full',
                'text-danger' => $isDanger,
                'text-muted group-hover:text-primary' => ! $isDanger,
            ])>
                {{ $icon }}
            </span>
        @endif

        <span class="min-w-0 flex-1">
            <span class="block truncate font-normal">{{ $slot }}</span>
            @if ($description)
                <span class="mt-0.5 block truncate text-xs text-muted">{{ $description }}</span>
            @endif
        </span>

        @if ($resolvedKbd)
            <kbd class="ml-auto inline-flex h-4.5 shrink-0 items-center rounded bg-elevated px-1 font-mono text-[10px] text-muted select-none">
                {{ $resolvedKbd }}
            </kbd>
        @endif
    </button>
@endif
