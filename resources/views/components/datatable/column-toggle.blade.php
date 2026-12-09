@props([
    'label' => 'Columns',
    'title' => 'Columns',
    'for' => null,
])

<x-lazy::popover position="bottom-end" width="w-52" :title="$title" :close-button="true" {{ $attributes }}>
    <x-slot:trigger>
        <x-lazy::button size="sm" variant="secondary">
            <x-slot:icon>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <path d="M9 4v16M15 4v16" />
                </svg>
            </x-slot:icon>
            {{ $label }}
        </x-lazy::button>
    </x-slot:trigger>

    <div data-dt-columns-list @if ($for) data-dt-for="{{ $for }}" @endif class="space-y-1 pb-2"></div>
</x-lazy::popover>
