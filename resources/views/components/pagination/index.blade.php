@props([
    'paginator' => null,
    'total' => null,
    'perPage' => 15,
    'currentPage' => 1,
    'pageName' => 'page',
    'onEachSide' => 1,
    'size' => 'sm',
    'variant' => 'outline',
    'shape' => 'default',
    'showSummary' => true,
    'simple' => false,
    'navigate' => false,
    'livewire' => false,
    'prevLabel' => 'Previous',
    'nextLabel' => 'Next',
])

@php
    $isLengthAware = $paginator instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator;
    $isPaginator = $paginator instanceof \Illuminate\Contracts\Pagination\Paginator;

    if ($isLengthAware) {
        $resolvedTotal = (int) $paginator->total();
        $resolvedPerPage = max(1, (int) $paginator->perPage());
        $resolvedCurrent = max(1, (int) $paginator->currentPage());
        $resolvedLast = max(1, (int) $paginator->lastPage());
        $resolvedPageName = $paginator->getPageName();
        $firstItem = $paginator->firstItem() ?? 0;
        $lastItem = $paginator->lastItem() ?? 0;
        $hasPages = $paginator->hasPages();
        $onFirst = $paginator->onFirstPage();
        $hasMore = $paginator->hasMorePages();
        $prevUrl = $paginator->previousPageUrl();
        $nextUrl = $paginator->nextPageUrl();
        $urlFor = fn (int $page): string => $paginator->url($page);
    } elseif ($isPaginator) {
        $resolvedTotal = null;
        $resolvedPerPage = max(1, (int) $paginator->perPage());
        $resolvedCurrent = max(1, (int) $paginator->currentPage());
        $resolvedLast = null;
        $resolvedPageName = $paginator->getPageName();
        $firstItem = $paginator->firstItem() ?? 0;
        $lastItem = $paginator->lastItem() ?? 0;
        $hasPages = $paginator->hasPages();
        $onFirst = $paginator->onFirstPage();
        $hasMore = $paginator->hasMorePages();
        $prevUrl = $paginator->previousPageUrl();
        $nextUrl = $paginator->nextPageUrl();
        $urlFor = fn (int $page): string => $paginator->url($page);
    } else {
        $resolvedTotal = max(0, (int) ($total ?? 0));
        $resolvedPerPage = max(1, (int) $perPage);
        $resolvedLast = max(1, (int) ceil($resolvedTotal / $resolvedPerPage));
        $resolvedCurrent = max(1, min($resolvedLast, (int) $currentPage));
        $resolvedPageName = (string) $pageName;
        $firstItem = $resolvedTotal > 0 ? (($resolvedCurrent - 1) * $resolvedPerPage) + 1 : 0;
        $lastItem = $resolvedTotal > 0 ? min($resolvedTotal, $resolvedCurrent * $resolvedPerPage) : 0;
        $hasPages = $resolvedLast > 1;
        $onFirst = $resolvedCurrent <= 1;
        $hasMore = $resolvedCurrent < $resolvedLast;
        $urlFor = fn (int $page): string => request()->fullUrlWithQuery([$resolvedPageName => $page]);
        $prevUrl = $onFirst ? null : $urlFor($resolvedCurrent - 1);
        $nextUrl = $hasMore ? $urlFor($resolvedCurrent + 1) : null;
    }

    // Build sliding window of page numbers & '...' gaps
    $elements = [];
    if (! $simple && $resolvedLast !== null && $resolvedLast > 1) {
        $side = max(0, (int) $onEachSide);
        $pages = collect([1, $resolvedLast])
            ->merge(range(max(1, $resolvedCurrent - $side), min($resolvedLast, $resolvedCurrent + $side)))
            ->unique()
            ->sort()
            ->values();

        $prev = 0;
        foreach ($pages as $p) {
            if ($prev > 0 && $p - $prev === 2) {
                $elements[] = $prev + 1;
            } elseif ($prev > 0 && $p - $prev > 2) {
                $elements[] = '...';
            }
            $elements[] = $p;
            $prev = $p;
        }
    }

    $sizeConfig = match ($size) {
        'xs' => ['btn' => 'h-7 min-w-7 px-2 text-xs', 'nav' => 'h-7 px-2 text-xs gap-1', 'icon' => 'size-3.5'],
        'md' => ['btn' => 'h-9 min-w-9 px-3 text-sm', 'nav' => 'h-9 px-3 text-sm gap-1.5', 'icon' => 'size-4'],
        'lg' => ['btn' => 'h-10 min-w-10 px-3.5 text-sm', 'nav' => 'h-10 px-3.5 text-sm gap-2', 'icon' => 'size-4'],
        default => ['btn' => 'h-8 min-w-8 px-2.5 text-xs', 'nav' => 'h-8 px-2.5 text-xs gap-1', 'icon' => 'size-3.5'],
    };

    $radiusClass = $shape === 'pill'
        ? 'rounded-full'
        : ($size === 'xs' ? 'rounded-md' : 'rounded-lg');

    $activeClass = 'bg-accent text-accent-foreground border border-transparent';

    $idleClass = match ($variant) {
        'filled' => 'border border-transparent bg-elevated/75 text-secondary hover:bg-elevated hover:text-primary',
        default => 'border border-strong/70 bg-transparent text-secondary hover:bg-elevated/60 hover:text-primary',
    };

    $disabledClass = 'pointer-events-none opacity-45';
@endphp

@if ($hasPages)
    <nav
        role="navigation"
        aria-label="Pagination"
        data-lazy-pagination
        {{ $attributes->class(['flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between']) }}
    >
        @if ($showSummary && ($firstItem > 0 || $resolvedTotal !== null))
            <p class="text-xs text-secondary tabular-nums">
                @if ($resolvedTotal !== null)
                    Showing <span class="font-medium text-primary">{{ $firstItem }}</span>–<span class="font-medium text-primary">{{ $lastItem }}</span>
                    of <span class="font-medium text-primary">{{ number_format($resolvedTotal) }}</span> results
                @else
                    Showing <span class="font-medium text-primary">{{ $firstItem }}</span>–<span class="font-medium text-primary">{{ $lastItem }}</span>
                @endif
            </p>
        @endif

        <div @class(['flex flex-wrap items-center gap-1', 'sm:ml-auto' => ! $showSummary])>
            {{-- Previous Button --}}
            @if ($onFirst)
                <span
                    aria-disabled="true"
                    aria-label="{{ $prevLabel }}"
                    class="inline-flex items-center justify-center font-medium select-none {{ $sizeConfig['nav'] }} {{ $radiusClass }} {{ $idleClass }} {{ $disabledClass }}"
                >
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span class="hidden sm:inline">{{ $prevLabel }}</span>
                </span>
            @elseif ($livewire)
                <button
                    type="button"
                    wire:click="previousPage('{{ $resolvedPageName }}')"
                    wire:loading.attr="disabled"
                    aria-label="{{ $prevLabel }}"
                    class="inline-flex cursor-pointer items-center justify-center font-medium select-none transition-colors {{ $sizeConfig['nav'] }} {{ $radiusClass }} {{ $idleClass }}"
                >
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span class="hidden sm:inline">{{ $prevLabel }}</span>
                </button>
            @else
                <a
                    href="{{ $prevUrl }}"
                    rel="prev"
                    @if ($navigate) wire:navigate @endif
                    aria-label="{{ $prevLabel }}"
                    class="inline-flex items-center justify-center font-medium select-none transition-colors {{ $sizeConfig['nav'] }} {{ $radiusClass }} {{ $idleClass }}"
                >
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span class="hidden sm:inline">{{ $prevLabel }}</span>
                </a>
            @endif

            {{-- Numbered Page Links --}}
            @if (! $simple && $elements !== [])
                @foreach ($elements as $element)
                    @if ($element === '...')
                        <span class="inline-flex items-center justify-center font-mono text-muted select-none {{ $sizeConfig['btn'] }}" aria-hidden="true">…</span>
                    @elseif ($element === $resolvedCurrent)
                        <span
                            aria-current="page"
                            class="inline-flex items-center justify-center font-medium tabular-nums select-none {{ $sizeConfig['btn'] }} {{ $radiusClass }} {{ $activeClass }}"
                        >
                            {{ $element }}
                        </span>
                    @elseif ($livewire)
                        <button
                            type="button"
                            wire:click="gotoPage({{ $element }}, '{{ $resolvedPageName }}')"
                            wire:loading.attr="disabled"
                            aria-label="Page {{ $element }}"
                            class="inline-flex cursor-pointer items-center justify-center font-medium tabular-nums select-none transition-colors {{ $sizeConfig['btn'] }} {{ $radiusClass }} {{ $idleClass }}"
                        >
                            {{ $element }}
                        </button>
                    @else
                        <a
                            href="{{ $urlFor($element) }}"
                            @if ($navigate) wire:navigate @endif
                            aria-label="Page {{ $element }}"
                            class="inline-flex items-center justify-center font-medium tabular-nums select-none transition-colors {{ $sizeConfig['btn'] }} {{ $radiusClass }} {{ $idleClass }}"
                        >
                            {{ $element }}
                        </a>
                    @endif
                @endforeach
            @elseif ($simple && $resolvedLast !== null)
                <span class="px-2 text-xs text-secondary tabular-nums">
                    Page <span class="font-medium text-primary">{{ $resolvedCurrent }}</span> of <span class="font-medium text-primary">{{ $resolvedLast }}</span>
                </span>
            @endif

            {{-- Next Button --}}
            @if (! $hasMore)
                <span
                    aria-disabled="true"
                    aria-label="{{ $nextLabel }}"
                    class="inline-flex items-center justify-center font-medium select-none {{ $sizeConfig['nav'] }} {{ $radiusClass }} {{ $idleClass }} {{ $disabledClass }}"
                >
                    <span class="hidden sm:inline">{{ $nextLabel }}</span>
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m9 18 6-6-6-6" />
                    </svg>
                </span>
            @elseif ($livewire)
                <button
                    type="button"
                    wire:click="nextPage('{{ $resolvedPageName }}')"
                    wire:loading.attr="disabled"
                    aria-label="{{ $nextLabel }}"
                    class="inline-flex cursor-pointer items-center justify-center font-medium select-none transition-colors {{ $sizeConfig['nav'] }} {{ $radiusClass }} {{ $idleClass }}"
                >
                    <span class="hidden sm:inline">{{ $nextLabel }}</span>
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m9 18 6-6-6-6" />
                    </svg>
                </button>
            @else
                <a
                    href="{{ $nextUrl }}"
                    rel="next"
                    @if ($navigate) wire:navigate @endif
                    aria-label="{{ $nextLabel }}"
                    class="inline-flex items-center justify-center font-medium select-none transition-colors {{ $sizeConfig['nav'] }} {{ $radiusClass }} {{ $idleClass }}"
                >
                    <span class="hidden sm:inline">{{ $nextLabel }}</span>
                    <svg class="{{ $sizeConfig['icon'] }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="m9 18 6-6-6-6" />
                    </svg>
                </a>
            @endif
        </div>
    </nav>
@endif
