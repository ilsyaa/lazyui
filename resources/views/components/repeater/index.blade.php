@props([
    'id' => null,
    'name' => 'items',
    'label' => null,
    'hint' => null,
    'error' => null,
    'min' => 0,
    'max' => null,
    'variant' => 'card',
    'addLabel' => 'Add item',
    'emptyText' => 'No items added yet.',
    'reorderable' => true,
    'cloneable' => true,
    'collapsible' => false,
    'collapsed' => false,
])

@php
    $repeaterId = $id ?? $attributes->get('id') ?? 'lazy-repeater-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $resolvedError = $error;
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }
@endphp

<div
    id="{{ $repeaterId }}"
    data-lazy-repeater
    data-name="{{ $name }}"
    data-variant="{{ $variant }}"
    data-min="{{ (int) $min }}"
    @if ($max !== null) data-max="{{ (int) $max }}" @endif
    data-reorderable="{{ $reorderable ? 'true' : 'false' }}"
    data-cloneable="{{ $cloneable ? 'true' : 'false' }}"
    data-collapsible="{{ $collapsible ? 'true' : 'false' }}"
    {{ $attributes->except(['id'])->class(['w-full space-y-2.5']) }}
>
    @if ($label || $hint)
        <div class="flex flex-wrap items-baseline justify-between gap-2">
            @if ($label)
                <span class="text-sm font-medium text-primary">{{ $label }}</span>
            @endif
            @if ($hint)
                <span class="text-xs text-muted">{{ $hint }}</span>
            @endif
        </div>
    @endif

    {{-- Items List --}}
    <div data-repeater-list class="{{ $variant === 'inline' ? 'space-y-2.5' : 'space-y-3' }}">
        {{ $slot }}
    </div>

    {{-- Empty State --}}
    <div
        data-repeater-empty
        hidden
        class="rounded-xl border border-dashed border-subtle bg-elevated/25 px-4 py-6 text-center text-xs text-muted"
    >
        {{ $emptyText }}
    </div>

    {{-- Template for New Rows --}}
    @isset($template)
        <template data-repeater-template>
            {{ $template }}
        </template>
    @endisset

    {{-- Footer Add Action --}}
    <div class="space-y-1.5 pt-1">
        @isset($add)
            <div data-repeater-add>{{ $add }}</div>
        @else
            <button
                type="button"
                data-repeater-add
                class="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-strong/60 bg-elevated/20 px-3.5 py-2 text-xs font-medium text-secondary transition-all duration-150 hover:border-accent/60 hover:bg-accent/6 hover:text-primary disabled:cursor-not-allowed disabled:opacity-45"
            >
                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                    <path d="M12 5v14M5 12h14" />
                </svg>
                <span>{{ $addLabel }}</span>
                <span data-repeater-counter class="ml-1 rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted tabular-nums"></span>
            </button>
        @endisset
    </div>

    @if ($resolvedError)
        <p class="text-xs text-danger">{{ $resolvedError }}</p>
    @endif
</div>
