@props([
    'colspan' => 1,
    'title' => 'No records found',
    'description' => null,
])

<tr class="lazy-table-empty">
    <td colspan="{{ $colspan }}" class="px-6 py-12 text-center">
        <div class="mx-auto flex max-w-xs flex-col items-center">
            @isset($icon)
                <div class="mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-elevated text-muted [&>svg]:size-5">
                    {{ $icon }}
                </div>
            @else
                <div class="mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-elevated text-muted">
                    <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <rect width="18" height="14" x="3" y="5" rx="2" />
                        <path d="M3 10h18" />
                        <path d="M9 15h6" />
                    </svg>
                </div>
            @endisset

            <p class="text-sm font-medium text-primary">{{ $title }}</p>

            @if ($description)
                <p class="mt-1 text-xs leading-relaxed text-secondary">{{ $description }}</p>
            @endif

            @if ($slot->isNotEmpty())
                <div class="mt-4">
                    {{ $slot }}
                </div>
            @endif
        </div>
    </td>
</tr>
