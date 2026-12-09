@props([
    'id' => null,
    'placeholder' => 'Search for actions, people, or pages...',
    'inline' => false,
    'shortcut' => 'k',
    'scopes' => [],
    'scopesLabel' => "I'm looking for...",
    'src' => null,
    'debounce' => 200,
    'width' => 'max-w-xl',
    'maxHeight' => 'max-h-[min(60dvh,26rem)]',
    'emptyText' => 'No results found.',
])

@php
    $cmdId = $id ?? $attributes->get('id') ?? 'lazy-cmd-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $resolvedScopes = is_string($scopes) ? json_decode($scopes, true) : $scopes;
    $resolvedScopes = is_array($resolvedScopes) ? $resolvedScopes : [];
    $shortcutKey = $shortcut === false || $shortcut === 'false' || $shortcut === '' ? '' : strtolower((string) $shortcut);
@endphp

<div
    id="{{ $cmdId }}"
    data-lazy-command
    data-inline="{{ $inline ? 'true' : 'false' }}"
    data-shortcut="{{ $shortcutKey }}"
    @if ($src) data-src="{{ $src }}" @endif
    data-debounce="{{ (int) $debounce }}"
    {{ $attributes->except(['id'])->class(['relative', "w-full {$width}" => $inline]) }}
>
    @isset($trigger)
        <div data-lazy-command-trigger class="inline-flex">
            {{ $trigger }}
        </div>
    @endisset

    @if (! $inline)
        <dialog
            data-lazy-command-dialog
            aria-label="Command palette"
            class="fixed inset-0 z-50 m-auto w-full {{ $width }} overflow-visible bg-transparent p-4 backdrop:bg-black/50 backdrop:backdrop-blur-xs open:flex open:items-start open:justify-center sm:pt-[12vh]"
        >
    @endif

    <div
        data-lazy-command-panel
        @class([
            'lazy-surface flex w-full flex-col overflow-hidden rounded-2xl bg-card text-primary',
            $width => $inline,
        ])
    >
        {{-- Search Header --}}
        <div class="flex items-center gap-2.5 border-b border-subtle/60 px-4 py-3">
            <svg class="size-4 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7.5" />
                <path d="m20 20-3.5-3.5" />
            </svg>

            <input
                type="search"
                autocomplete="off"
                spellcheck="false"
                data-lazy-command-input
                placeholder="{{ $placeholder }}"
                class="min-w-0 flex-1 bg-transparent text-sm text-primary placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />

            <svg data-lazy-command-spinner hidden class="size-4 shrink-0 animate-spin text-muted" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" />
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
            </svg>

            <button
                type="button"
                data-lazy-command-clear
                hidden
                aria-label="Clear search"
                class="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-elevated text-muted transition-colors hover:text-primary"
            >
                <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>

            @if (! $inline)
                <button
                    type="button"
                    data-lazy-command-close
                    class="hidden cursor-pointer rounded-md border border-subtle/70 bg-elevated/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted transition-colors hover:text-primary sm:inline-flex"
                >
                    ESC
                </button>
            @elseif ($shortcutKey !== '')
                <kbd class="hidden shrink-0 items-center rounded-md border border-subtle/70 bg-elevated/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted sm:inline-flex">
                    ⌘{{ strtoupper($shortcutKey) }}
                </kbd>
            @endif
        </div>

        {{-- Optional Scope Filter Chips --}}
        @if ($resolvedScopes !== [] || isset($scopesSlot))
            <div data-lazy-command-scopes class="border-b border-subtle/50 px-4 py-2.5">
                @if ($scopesLabel)
                    <p class="mb-2 text-[11px] font-medium text-muted">{{ $scopesLabel }}</p>
                @endif
                <div class="flex flex-wrap items-center gap-1.5">
                    @foreach ($resolvedScopes as $sc)
                        @php
                            $scVal = is_array($sc) ? ($sc['value'] ?? '') : (string) $sc;
                            $scLabel = is_array($sc) ? ($sc['label'] ?? $scVal) : (string) $sc;
                            $scIcon = is_array($sc) ? ($sc['icon'] ?? null) : null;
                        @endphp
                        <button
                            type="button"
                            data-lazy-command-scope="{{ $scVal }}"
                            data-active="false"
                            class="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-subtle bg-elevated/60 px-2.5 py-1 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary data-[active=true]:border-accent/50 data-[active=true]:bg-accent/14 data-[active=true]:text-primary"
                        >
                            @if ($scIcon)
                                <span class="inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-full">{!! $scIcon !!}</span>
                            @endif
                            <span>{{ $scLabel }}</span>
                            <span data-scope-clear hidden class="text-muted">×</span>
                        </button>
                    @endforeach
                    @isset($scopesSlot)
                        {{ $scopesSlot }}
                    @endisset
                </div>
            </div>
        @endif

        {{-- Results List --}}
        <div data-lazy-command-list data-lazy-scroll class="{{ $maxHeight }} overflow-y-auto p-2">
            {{ $slot }}
            @if (! str_contains((string) $slot, 'data-lazy-command-empty'))
                <x-lazy::command.empty>{{ $emptyText }}</x-lazy::command.empty>
            @endif
        </div>

        @isset($footer)
            <div class="border-t border-subtle/60 bg-elevated/30 px-4 py-2 text-[11px] text-muted">
                {{ $footer }}
            </div>
        @elseif (! $inline)
            <div class="flex items-center justify-between border-t border-subtle/60 bg-elevated/25 px-4 py-2 text-[11px] text-muted">
                <div class="flex items-center gap-3">
                    <span><kbd class="rounded bg-elevated px-1 py-0.5 font-mono text-[10px]">↑↓</kbd> Navigate</span>
                    <span><kbd class="rounded bg-elevated px-1 py-0.5 font-mono text-[10px]">↵</kbd> Open</span>
                </div>
                @if ($shortcutKey !== '')
                    <span><kbd class="rounded bg-elevated px-1 py-0.5 font-mono text-[10px]">⌘{{ strtoupper($shortcutKey) }}</kbd> Toggle</span>
                @endif
            </div>
        @endisset
    </div>

    @if (! $inline)
        </dialog>
    @endif
</div>
