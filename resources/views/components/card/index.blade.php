@props([
    'title' => null,
    'description' => null,
    'padding' => 'md',
    'hover' => false,
])

@php
    $paddingClass = match ($padding) {
        'none' => 'p-0',
        'sm' => 'p-4',
        'lg' => 'p-8',
        default => 'p-6',
    };
@endphp

<div {{ $attributes->class([
    'lazy-surface rounded-2xl bg-card text-primary',
    $paddingClass,
    'transition-colors duration-150 hover:bg-elevated/50' => $hover,
]) }}>
    @if (isset($header) || $title || $description)
        <div @class(['mb-4' => $slot->isNotEmpty()])>
            @isset($header)
                {{ $header }}
            @else
                @if ($title)
                    <h3 class="text-base font-medium text-primary">{{ $title }}</h3>
                @endif
                @if ($description)
                    <p class="mt-1 text-sm text-secondary">{{ $description }}</p>
                @endif
            @endisset
        </div>
    @endif

    {{ $slot }}

    @isset($footer)
        <div class="mt-6">
            {{ $footer }}
        </div>
    @endisset
</div>
