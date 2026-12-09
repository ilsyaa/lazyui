@props([
    'striped' => false,
    'bordered' => false,
    'hover' => true,
    'compact' => false,
    'stickyHeader' => false,
    'loading' => false,
    'maxHeight' => null,
    'bare' => false,
])

<div
    data-lazy-table
    @if ($striped) data-striped="true" @endif
    @if ($bordered) data-bordered="true" @endif
    @if ($hover) data-hover="true" @endif
    @if ($compact) data-compact="true" @endif
    @if ($stickyHeader) data-sticky-header="true" @endif
    @if ($loading) data-loading="true" aria-busy="true" @endif
    {{ $attributes->only('class')->class([
        'lazy-table-wrap relative w-full overflow-hidden',
        'lazy-surface rounded-2xl bg-card' => ! $bare,
    ]) }}
>
    @isset($header)
        <div class="border-b border-subtle/80 px-4 py-3 sm:px-5">
            {{ $header }}
        </div>
    @endisset

    <div
        class="lazy-table-scroll relative w-full overflow-x-auto"
        @if ($maxHeight) style="max-height: {{ $maxHeight }}; overflow-y: auto;" @endif
    >
        @if ($loading)
            <div class="lazy-table-loading-bar" aria-hidden="true"></div>
        @endif

        <table class="lazy-table w-full border-collapse text-left text-sm text-primary">
            {{ $slot }}
        </table>
    </div>

    @if (isset($footer) || isset($pagination))
        <div class="border-t border-subtle/80 px-4 py-3 sm:px-5">
            {{ $footer ?? $pagination }}
        </div>
    @endif
</div>
