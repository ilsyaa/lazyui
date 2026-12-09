@props([
    'label',
    'width' => 'w-44',
    'disabled' => false,
])

<div data-lazy-context-menu-submenu class="relative">
    <button
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded="false"
        tabindex="-1"
        data-lazy-context-menu-subtrigger
        @disabled($disabled)
        @if ($disabled) aria-disabled="true" @endif
        {{ $attributes->class([
            'lazy-context-menu-item group flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] transition-colors duration-100 focus:outline-none',
            'cursor-not-allowed opacity-45' => $disabled,
            'cursor-pointer text-primary hover:bg-elevated/75 focus:bg-elevated/75' => ! $disabled,
        ]) }}
    >
        @isset($icon)
            <span class="inline-flex size-3.5 shrink-0 items-center justify-center text-muted group-hover:text-primary [&>svg]:size-full">
                {{ $icon }}
            </span>
        @endisset

        <span class="min-w-0 flex-1 truncate font-normal">{{ $label }}</span>

        <svg class="ml-auto size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m9 18 6-6-6-6" />
        </svg>
    </button>

    <div
        role="menu"
        data-lazy-context-menu-subpanel
        class="lazy-context-menu-panel lazy-surface fixed z-70 hidden {{ $width }} overflow-hidden rounded-xl bg-card p-1 text-primary"
    >
        <div data-lazy-scroll class="max-h-64 overflow-y-auto">
            {{ $slot }}
        </div>
    </div>
</div>
