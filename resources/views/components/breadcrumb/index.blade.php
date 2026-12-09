@props([
    'separator' => 'chevron',
])

<nav aria-label="Breadcrumb" {{ $attributes->class('flex min-w-0 items-center') }}>
    <ol class="flex min-w-0 items-center gap-1.5 text-sm text-secondary">
        {{ $slot }}
    </ol>
</nav>
