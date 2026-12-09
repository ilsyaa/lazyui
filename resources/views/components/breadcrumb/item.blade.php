@aware(['separator' => 'chevron'])

@props([
    'href' => null,
    'active' => false,
    'navigate' => false,
])

<li class="group/bc flex min-w-0 items-center gap-1.5">
    <span class="inline-flex shrink-0 items-center text-muted group-first/bc:hidden" aria-hidden="true">
        @if ($separator === 'slash')
            <span class="px-0.5 text-xs select-none">/</span>
        @elseif ($separator === 'dot')
            <span class="mx-0.5 size-1 rounded-full bg-current opacity-60"></span>
        @elseif ($separator === 'arrow')
            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
            </svg>
        @else
            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="m9 6 6 6-6 6" />
            </svg>
        @endif
    </span>

    @if ($href && ! $active)
        <a
            href="{{ $href }}"
            @if ($navigate) wire:navigate @endif
            {{ $attributes->class('inline-flex min-w-0 items-center gap-1.5 truncate text-secondary transition-colors hover:text-primary') }}
        >
            @isset($icon)
                <span class="inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
            @endisset
            <span class="truncate">{{ $slot }}</span>
        </a>
    @else
        <span
            @if ($active) aria-current="page" @endif
            {{ $attributes->class([
                'inline-flex min-w-0 items-center gap-1.5 truncate',
                'font-medium text-primary' => $active,
                'text-secondary' => ! $active,
            ]) }}
        >
            @isset($icon)
                <span class="inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-full">{{ $icon }}</span>
            @endisset
            <span class="truncate">{{ $slot }}</span>
        </span>
    @endif
</li>
