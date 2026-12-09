@props([
    'id' => null,
    'src' => null,
    'serverSide' => false,
    'order' => null,
    'pageLength' => 10,
    'stateSave' => false,
    'rowKey' => 'id',
    'columnControl' => null,
    'density' => 'default',
    'border' => 'horizontal',
    'striped' => false,
    'hoverable' => true,
    'config' => [],
])

@php
    $tableId = $id ?: 'lazy-dt-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $hasHeader = isset($header) && trim($header->toHtml()) !== '';
    $hasBulk = isset($bulk) && trim($bulk->toHtml()) !== '';
    $hasFooter = isset($footer) && trim($footer->toHtml()) !== '';
    $resolvedColumnControl = $columnControl === true ? 'top' : ($columnControl ?: null);

    $dtConfig = array_filter([
        'ajax' => $src,
        'serverSide' => $src ? (bool) $serverSide : null,
        'order' => $order,
        'pageLength' => (int) $pageLength,
        'stateSave' => (bool) $stateSave,
        'rowKey' => $rowKey,
        'selectable' => $hasBulk ? true : null,
        'columnControl' => $resolvedColumnControl,
    ], static fn (mixed $v): bool => $v !== null);

    $dtConfig = array_merge($dtConfig, $config);
@endphp

<div
    data-density="{{ $density }}"
    data-border="{{ $border }}"
    @if ($striped) data-striped @endif
    @if ($hoverable) data-hoverable @endif
    {{ $attributes->class(['lazy-datatable lazy-surface relative w-full rounded-2xl bg-card']) }}
>
    @if ($hasBulk)
        <div
            data-dt-bulk-bar
            hidden
            class="overflow-hidden rounded-t-2xl border-b border-subtle/50 bg-elevated/45"
        >
            <div class="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs">
                <div class="flex items-center gap-2">
                    <span data-dt-selected-count class="font-medium text-primary">0 selected</span>
                    <x-lazy::button size="xs" variant="ghost" data-dt-clear-selection>
                        Clear
                    </x-lazy::button>
                </div>
                <div data-dt-bulk-actions class="flex flex-wrap items-center gap-2">
                    {{ $bulk }}
                </div>
            </div>
        </div>
    @endif

    @if ($hasHeader)
        <div
            data-dt-header
            {{ $header->attributes->class(['lazy-dt-header flex flex-wrap items-center justify-between gap-3 px-5 py-4']) }}
        >
            {{ $header }}
        </div>
    @endif

    <table
        id="{{ $tableId }}"
        data-lazy-datatable
        data-dt-config='@json($dtConfig)'
        class="display w-full"
    >
        @isset($columns)
            <thead>
                <tr>
                    {{ $columns }}
                </tr>
            </thead>
        @endisset
        {{ $slot }}
    </table>

    @if ($hasFooter)
        <div
            data-dt-footer
            {{ $footer->attributes->class(['lazy-dt-footer flex flex-wrap items-center justify-between gap-3 border-t border-subtle/50 px-5 py-3']) }}
        >
            {{ $footer }}
        </div>
    @endif
</div>
