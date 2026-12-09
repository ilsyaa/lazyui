@props([
    'title' => 'Item',
    'index' => '__INDEX__',
    'collapsed' => false,
])

@aware([
    'variant' => 'card',
    'reorderable' => true,
    'cloneable' => true,
    'collapsible' => false,
])

@if ($variant === 'inline')
    <div
        data-repeater-item
        data-repeater-index="{{ $index }}"
        {{ $attributes->class(['flex items-start gap-2 rounded-xl transition-opacity duration-150']) }}
    >
        @if ($reorderable)
            <button
                type="button"
                data-repeater-handle
                title="Drag to reorder"
                aria-label="Drag to reorder"
                class="inline-flex size-8 shrink-0 cursor-grab items-center justify-center rounded-lg text-muted/70 transition-colors hover:bg-elevated hover:text-primary active:cursor-grabbing"
            >
                <svg class="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
                    <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
                    <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
                </svg>
            </button>
        @endif

        <div data-repeater-body class="min-w-0 flex-1">
            {{ $slot }}
        </div>

        <div class="flex shrink-0 items-center gap-0.5 pt-0.5">
            @if ($reorderable)
                <button
                    type="button"
                    data-repeater-up
                    title="Move up"
                    aria-label="Move up"
                    class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                >
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg>
                </button>
                <button
                    type="button"
                    data-repeater-down
                    title="Move down"
                    aria-label="Move down"
                    class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                >
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                </button>
            @endif

            @if ($cloneable)
                <button
                    type="button"
                    data-repeater-clone
                    title="Duplicate item"
                    aria-label="Duplicate item"
                    class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                >
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect width="14" height="14" x="8" y="8" rx="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                    </svg>
                </button>
            @endif

            <button
                type="button"
                data-repeater-remove
                title="Remove item"
                aria-label="Remove item"
                class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-35"
            >
                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
            </button>
        </div>
    </div>
@else
    <div
        data-repeater-item
        data-repeater-index="{{ $index }}"
        data-collapsed="{{ $collapsed ? 'true' : 'false' }}"
        {{ $attributes->class(['lazy-surface overflow-hidden rounded-xl bg-card']) }}
    >
        {{-- Item Header --}}
        <div class="flex items-center justify-between gap-2 border-b border-subtle/60 bg-elevated/35 px-3.5 py-2">
            <div class="flex min-w-0 items-center gap-2">
                @if ($reorderable)
                    <button
                        type="button"
                        data-repeater-handle
                        title="Drag to reorder"
                        aria-label="Drag to reorder"
                        class="inline-flex size-6 shrink-0 cursor-grab items-center justify-center rounded-md text-muted/70 transition-colors hover:bg-elevated hover:text-primary active:cursor-grabbing"
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" />
                            <circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" />
                            <circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" />
                        </svg>
                    </button>
                @endif

                @if ($collapsible)
                    <button
                        type="button"
                        data-repeater-toggle
                        aria-expanded="{{ $collapsed ? 'false' : 'true' }}"
                        aria-label="Toggle item"
                        class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary"
                    >
                        <svg data-repeater-chevron class="size-3.5 transition-transform duration-150 {{ $collapsed ? '-rotate-90' : '' }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m6 9 6 6 6-6" />
                        </svg>
                    </button>
                @endif

                <span class="inline-flex items-center gap-1.5 truncate text-xs font-medium text-primary">
                    <span data-repeater-title-text>{{ $title }}</span>
                    <span data-repeater-badge class="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums">
                        #{{ is_numeric($index) ? (int) $index + 1 : 1 }}
                    </span>
                </span>
            </div>

            <div class="flex shrink-0 items-center gap-0.5">
                @if ($reorderable)
                    <button
                        type="button"
                        data-repeater-up
                        title="Move up"
                        aria-label="Move up"
                        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6" /></svg>
                    </button>
                    <button
                        type="button"
                        data-repeater-down
                        title="Move down"
                        aria-label="Move down"
                        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                @endif

                @if ($cloneable)
                    <button
                        type="button"
                        data-repeater-clone
                        title="Duplicate item"
                        aria-label="Duplicate item"
                        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-primary disabled:cursor-not-allowed disabled:opacity-35"
                    >
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <rect width="14" height="14" x="8" y="8" rx="2" />
                            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                        </svg>
                    </button>
                @endif

                <button
                    type="button"
                    data-repeater-remove
                    title="Remove item"
                    aria-label="Remove item"
                    class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-35"
                >
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3 6h18" />
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                </button>
            </div>
        </div>

        {{-- Item Body --}}
        <div data-repeater-body @if ($collapsed) hidden @endif class="p-4">
            {{ $slot }}
        </div>
    </div>
@endif
