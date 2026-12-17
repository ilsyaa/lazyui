@props([
    'label' => null,
    'variant' => 'default',
    'collapsible' => false,
    'open' => false,
    'name' => null,
])

@if ($collapsible && $variant === 'label')
    <details
        @if ($open) open @endif
        @if ($name) name="{{ $name }}" @endif
        {{ $attributes->merge(['class' => 'lazy-nav-collapse group/nav-label space-y-1']) }}
    >
        <summary data-lazy-nav-section-label class="group/nav-label-trigger relative z-10 flex cursor-pointer list-none items-center gap-0 rounded-md px-2.5 py-1 text-xs font-medium text-muted transition-[gap,color] duration-150 select-none hover:gap-1.5 hover:text-secondary">
            <svg
                class="h-3 w-0 shrink-0 text-muted opacity-0 transition-[width,opacity,transform] duration-150 -rotate-90 group-hover/nav-label-trigger:w-3 group-hover/nav-label-trigger:text-secondary group-hover/nav-label-trigger:opacity-100 group-open/nav-label:rotate-0 motion-reduce:transition-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                <path d="M19 9L12 15L5 9" />
            </svg>

            <span class="truncate">{{ $label }}</span>
        </summary>

        <div class="space-y-0.5">
            {{ $slot }}
        </div>
    </details>
@elseif ($collapsible)
    <details
        data-lazy-nav-group
        @if ($open) open @endif
        @if ($name) name="{{ $name }}" @endif
        {{ $attributes->merge(['class' => 'lazy-nav-collapse group/nav-group']) }}
    >
        <summary data-lazy-nav-summary title="{{ $label }}" class="relative z-10 flex cursor-pointer list-none items-center justify-between gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-secondary transition-colors select-none hover:text-primary">
            <span class="flex min-w-0 items-center gap-2.5">
                @isset($icon)
                    <span data-lazy-nav-icon class="inline-flex size-4 shrink-0 items-center justify-center text-secondary group-hover/nav-group:text-primary [&>svg]:size-full">{{ $icon }}</span>
                @endisset

                <span data-lazy-nav-label class="truncate font-medium">{{ $label }}</span>
            </span>

            <svg
                data-lazy-nav-chevron
                class="size-3.5 shrink-0 text-secondary/75 transition-transform duration-200 -rotate-90 group-hover/nav-group:text-primary group-open/nav-group:rotate-0 motion-reduce:transition-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true"
            >
                <path d="M19 9L12 15L5 9" />
            </svg>
        </summary>

        <div data-lazy-nav-subitems class="mt-1 ml-4 space-y-0.5 border-l border-subtle pl-3">
            {{ $slot }}
        </div>
    </details>
@else
    <div {{ $attributes->merge(['class' => 'space-y-1']) }}>
        @if ($label)
            <p data-lazy-nav-section-label class="px-2.5 text-xs font-medium text-muted">{{ $label }}</p>
        @endif

        <div class="space-y-0.5">
            {{ $slot }}
        </div>
    </div>
@endif
