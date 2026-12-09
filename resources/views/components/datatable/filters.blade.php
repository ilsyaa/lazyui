@props([
    'mode' => 'popover',
    'title' => 'Filters',
    'width' => 'w-80 max-w-[calc(100vw-2rem)]',
    'label' => 'Filter',
    'for' => null,
])

@if ($mode === 'collapse')
    <x-lazy::button
        size="sm"
        variant="secondary"
        data-dt-filter-toggle
        :data-dt-for="$for"
        aria-expanded="false"
        {{ $attributes }}
    >
        <x-slot:icon>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18M7 12h10M10 18h4" />
            </svg>
        </x-slot:icon>
        {{ $label }}
        <span data-dt-filter-count @if ($for) data-dt-for="{{ $for }}" @endif hidden class="rounded-full bg-accent px-1.5 py-0.5 text-[10px] leading-none font-semibold text-accent-foreground">0</span>
    </x-lazy::button>

    <div
        data-dt-filter-collapse
        @if ($for) data-dt-for="{{ $for }}" @endif
        hidden
        class="overflow-hidden border-t border-subtle/50 bg-elevated/25"
    >
        <form data-dt-filters @if ($for) data-dt-for="{{ $for }}" @endif class="px-5 py-4" onsubmit="return false">
            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {{ $slot }}
            </div>
            <div class="mt-3 flex items-center justify-end gap-2">
                <x-lazy::button size="xs" variant="ghost" data-dt-filter-reset :data-dt-for="$for">
                    Reset
                </x-lazy::button>
            </div>
        </form>
    </div>
@else
    <x-lazy::popover position="bottom-end" :width="$width" :title="$title" :close-button="true" {{ $attributes }}>
        <x-slot:trigger>
            <x-lazy::button size="sm" variant="secondary">
                <x-slot:icon>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3 6h18M7 12h10M10 18h4" />
                    </svg>
                </x-slot:icon>
                {{ $label }}
                <span data-dt-filter-count @if ($for) data-dt-for="{{ $for }}" @endif hidden class="rounded-full bg-accent px-1.5 py-0.5 text-[10px] leading-none font-semibold text-accent-foreground">0</span>
            </x-lazy::button>
        </x-slot:trigger>

        <form data-dt-filters @if ($for) data-dt-for="{{ $for }}" @endif onsubmit="return false">
            <div class="space-y-3 pt-1 pb-3">
                {{ $slot }}
            </div>

            <div class="flex items-center justify-between border-t border-subtle/50 pt-2.5">
                <x-lazy::button size="xs" variant="ghost" class="-ml-2.5" data-dt-filter-reset :data-dt-for="$for">
                    Reset
                </x-lazy::button>
                <x-lazy::button size="xs" variant="secondary" data-lazy-popover-close>
                    Done
                </x-lazy::button>
            </div>
        </form>
    </x-lazy::popover>
@endif
