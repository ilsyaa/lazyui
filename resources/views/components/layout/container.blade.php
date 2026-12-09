@props([
    'size' => 'lg',
    'centered' => true,
    'padded' => false,
])

@php
    $maxWidth = match ($size) {
        'sm' => 'max-w-2xl',
        'md' => 'max-w-4xl',
        'lg' => 'max-w-5xl',
        'xl' => 'max-w-7xl',
        '2xl' => 'max-w-[1440px]',
        'wide' => 'max-w-[1600px]',
        'full' => 'max-w-none',
        default => 'max-w-5xl',
    };
@endphp

<div {{ $attributes->class([
    'w-full',
    $maxWidth,
    'mx-auto' => $centered,
    'px-4 sm:px-6 lg:px-8' => $padded,
]) }}>
    {{ $slot }}
</div>
