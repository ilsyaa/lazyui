@props([
    'label' => 'Navigation',
])

<nav aria-label="{{ $label }}" {{ $attributes->merge(['class' => 'space-y-4']) }}>
    {{ $slot }}
</nav>
