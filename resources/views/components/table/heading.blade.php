@props([
    'align' => 'start',
    'sortable' => false,
    'sorted' => null,
    'nowrap' => true,
])

@php
    $alignClass = match ($align) {
        'center' => 'text-center',
        'end', 'right' => 'text-right',
        default => 'text-left',
    };

    $justifyClass = match ($align) {
        'center' => 'justify-center',
        'end', 'right' => 'justify-end',
        default => 'justify-start',
    };

    $ariaSort = match ($sorted) {
        'asc' => 'ascending',
        'desc' => 'descending',
        default => null,
    };
@endphp

<th
    scope="col"
    @if ($ariaSort) aria-sort="{{ $ariaSort }}" @endif
    {{ $attributes->class([
        'lazy-table-th font-medium text-muted',
        $alignClass,
        'whitespace-nowrap' => $nowrap,
    ]) }}
>
    @if ($sortable)
        <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 font-medium transition-colors hover:text-primary {{ $justifyClass }}"
        >
            <span>{{ $slot }}</span>
            <svg class="size-3.5 shrink-0 {{ $sorted ? 'text-primary' : 'text-muted/60' }}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                @if ($sorted === 'asc')
                    <path d="m7 14 5-5 5 5" />
                @elseif ($sorted === 'desc')
                    <path d="m7 10 5 5 5-5" />
                @else
                    <path d="m7 15 5 5 5-5" />
                    <path d="m7 9 5-5 5 5" />
                @endif
            </svg>
        </button>
    @else
        {{ $slot }}
    @endif
</th>
