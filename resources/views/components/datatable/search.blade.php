@props([
    'placeholder' => 'Search...',
    'for' => null,
])

<div {{ $attributes->class(['lazy-dt-search relative inline-flex items-center min-w-0']) }}>
    <svg class="pointer-events-none absolute left-2.5 size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
        <circle cx="11.5" cy="11.5" r="8.5" />
        <path d="M18.5 18.5 22 22" />
    </svg>
    <input
        type="search"
        data-dt-search
        @if ($for) data-dt-for="{{ $for }}" @endif
        placeholder="{{ $placeholder }}"
        aria-label="{{ $placeholder }}"
        class="lazy-control lazy-input-surface h-8 w-full min-w-48 rounded-lg pr-7 pl-8 text-xs text-primary placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
    />
    <button
        type="button"
        data-dt-search-clear
        hidden
        aria-label="Clear search"
        title="Clear search"
        class="absolute right-1.5 inline-flex size-5 cursor-pointer items-center justify-center rounded text-muted transition-colors hover:bg-elevated hover:text-primary"
    >
        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
        </svg>
    </button>
</div>
