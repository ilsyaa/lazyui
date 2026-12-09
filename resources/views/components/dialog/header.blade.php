@props([
    'title' => null,
    'description' => null,
])

<div {{ $attributes->class('flex shrink-0 items-start justify-between gap-4 px-6 pt-6 pb-4') }}>
    @if ($title || $description || isset($icon))
        <div class="flex min-w-0 items-start gap-3.5">
            @isset($icon)
                <span class="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-elevated text-primary [&>svg]:size-4">
                    {{ $icon }}
                </span>
            @endisset

            <div class="min-w-0">
                @if ($title)
                    <h2 class="text-base font-medium leading-6 text-primary">{{ $title }}</h2>
                @endif
                @if ($description)
                    <p class="mt-1 text-sm leading-relaxed text-secondary">{{ $description }}</p>
                @endif
            </div>
        </div>
    @else
        <div class="min-w-0 flex-1">{{ $slot }}</div>
    @endif
</div>
