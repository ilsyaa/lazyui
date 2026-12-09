@props([
    'title' => null,
    'description' => null,
    'aside' => false,
    'divided' => false,
])

<section {{ $attributes->class([
    'border-b border-subtle pb-6 last:border-b-0 last:pb-0' => $divided,
    'grid grid-cols-1 gap-6 md:grid-cols-12' => $aside,
    'space-y-4' => ! $aside,
]) }}>
    @if (isset($header) || $title || $description)
        <div @class(['md:col-span-4' => $aside])>
            @isset($header)
                {{ $header }}
            @else
                @if ($title)
                    <h3 class="text-sm font-medium text-primary">{{ $title }}</h3>
                @endif
                @if ($description)
                    <p class="mt-1 text-xs leading-relaxed text-secondary">{{ $description }}</p>
                @endif
            @endisset
        </div>
    @endif

    <div @class([
        'space-y-4',
        'md:col-span-8' => $aside,
    ])>
        {{ $slot }}
    </div>
</section>
