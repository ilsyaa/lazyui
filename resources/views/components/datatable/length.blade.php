@props([
    'menu' => [10, 25, 50, 100],
    'for' => null,
])

<div {{ $attributes->class(['lazy-dt-length relative inline-flex items-center']) }}>
    <select
        data-dt-length
        @if ($for) data-dt-for="{{ $for }}" @endif
        aria-label="Rows per page"
        class="lazy-control lazy-select-surface h-8 min-w-16 cursor-pointer appearance-none rounded-lg pr-7 pl-3 text-xs tabular-nums text-primary focus:outline-none"
    >
        @foreach ($menu as $size)
            <option value="{{ $size }}" class="bg-card text-primary">{{ $size }}</option>
        @endforeach
    </select>
    <svg class="pointer-events-none absolute right-2.5 size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
    </svg>
</div>
