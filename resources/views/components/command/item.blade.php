@props([
    'value' => null,
    'scope' => null,
    'subtitle' => null,
    'meta' => null,
    'kbd' => null,
    'keywords' => null,
    'href' => null,
    'navigate' => false,
    'keepOpen' => false,
    'disabled' => false,
])

@php
    $classes = [
        'group/cmd-item flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors duration-100 focus:outline-none',
        'cursor-not-allowed opacity-45' => $disabled,
        'cursor-pointer text-primary hover:bg-elevated/75 data-[active=true]:bg-elevated' => ! $disabled,
    ];
    $tag = $href && ! $disabled ? 'a' : 'button';
    $hasTree = $slot->isNotEmpty() && ($subtitle !== null || $value !== null || isset($titleSlot));
@endphp

<div data-lazy-command-item-wrap @if ($scope) data-scope="{{ $scope }}" @endif>
    <{{ $tag }}
        @if ($tag === 'a')
            href="{{ $href }}"
            @if ($navigate) wire:navigate @endif
        @else
            type="button"
            @disabled($disabled)
            @if ($disabled) aria-disabled="true" @endif
        @endif
        data-lazy-command-item
        @if ($value !== null) data-value="{{ $value }}" @endif
        @if ($scope) data-scope="{{ $scope }}" @endif
        @if ($keywords) data-keywords="{{ $keywords }}" @endif
        @if ($keepOpen) data-keep-open @endif
        {{ $attributes->class($classes) }}
    >
        <div class="flex min-w-0 flex-1 items-center gap-2.5">
            @isset($icon)
                <span class="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-muted group-hover/cmd-item:text-primary [&>svg]:size-4">
                    {{ $icon }}
                </span>
            @endisset

            <div class="flex min-w-0 flex-1 items-baseline gap-2">
                <span data-cmd-title class="truncate text-[13px] font-medium text-primary">
                    @isset($titleSlot)
                        {{ $titleSlot }}
                    @else
                        {{ $slot }}
                    @endisset
                </span>

                @if ($subtitle)
                    <span data-cmd-subtitle class="truncate text-xs text-muted">{{ $subtitle }}</span>
                @endif
            </div>
        </div>

        @if ($meta !== null || $kbd)
            <div class="flex shrink-0 items-center gap-2">
                @if ($meta !== null)
                    <span class="font-mono text-[11px] text-muted tabular-nums">{{ $meta }}</span>
                @endif
                @if ($kbd)
                    <kbd class="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-subtle/70 bg-elevated/80 px-1.5 font-mono text-[10px] font-medium text-muted select-none">
                        {{ $kbd }}
                    </kbd>
                @endif
            </div>
        @endif
    </{{ $tag }}>

    @if (isset($tree))
        <div class="mt-0.5 mb-1 ml-5 space-y-0.5 border-l border-subtle pl-3">
            {{ $tree }}
        </div>
    @endif
</div>
