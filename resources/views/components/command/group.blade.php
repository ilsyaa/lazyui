@props([
    'label' => null,
    'count' => true,
])

<div data-lazy-command-group class="mb-2 last:mb-0">
    @if ($label)
        <div class="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-muted select-none">
            <span>{{ $label }}</span>
            @if ($count)
                <span data-lazy-command-group-count class="font-mono text-[10px] text-muted/80 tabular-nums"></span>
            @endif
        </div>
    @endif

    <div data-lazy-command-group-items class="space-y-0.5">
        {{ $slot }}
    </div>
</div>
