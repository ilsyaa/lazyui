@props([
    'sticky' => true,
])

<header {{ $attributes->class([
    'lazy-header z-35 flex h-12 shrink-0 items-center justify-between gap-4 bg-sidebar px-4 sm:px-6 lg:px-10',
    'sticky top-0' => $sticky,
]) }}>
    <div class="flex min-w-0 items-center gap-3">
        {{ $slot }}
    </div>

    @isset($actions)
        <div class="flex shrink-0 items-center gap-2">
            {{ $actions }}
        </div>
    @endisset
</header>
