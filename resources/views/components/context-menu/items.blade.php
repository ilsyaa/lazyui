@props([
    'items' => [],
])

@php
    $normalized = is_string($items) ? json_decode($items, true) : $items;
    $normalized = is_array($normalized) ? $normalized : [];
@endphp

@foreach ($normalized as $item)
    @if ($item === '---' || (is_array($item) && (in_array($item['type'] ?? null, ['separator', 'divider'], true) || ! empty($item['separator']) || ! empty($item['divider']))))
        <x-lazy::context-menu.separator />
    @elseif (is_array($item) && (($item['type'] ?? null) === 'label' || isset($item['heading'])))
        <x-lazy::context-menu.label>{{ $item['heading'] ?? $item['label'] ?? '' }}</x-lazy::context-menu.label>
    @elseif (is_array($item) && (! empty($item['children']) || ! empty($item['items'])))
        @php
            $children = $item['children'] ?? $item['items'] ?? [];
            $submenuBag = new \Illuminate\View\ComponentAttributeBag(is_array($item['attributes'] ?? null) ? $item['attributes'] : []);
        @endphp
        <x-lazy::context-menu.submenu
            :label="$item['label'] ?? $item['text'] ?? $item['title'] ?? ''"
            :width="$item['width'] ?? 'w-44'"
            :disabled="(bool) ($item['disabled'] ?? false)"
            {{ $submenuBag }}
        >
            @if (! empty($item['icon']))
                <x-slot:icon>{!! $item['icon'] !!}</x-slot:icon>
            @endif

            <x-lazy::context-menu.items :items="$children" />
        </x-lazy::context-menu.submenu>
    @elseif (is_array($item))
        @php
            $variant = $item['variant'] ?? (! empty($item['danger']) ? 'danger' : 'default');
            $itemBag = new \Illuminate\View\ComponentAttributeBag(is_array($item['attributes'] ?? null) ? $item['attributes'] : []);
            $keepOpen = (bool) ($item['keepOpen'] ?? $item['keep_open'] ?? false);
        @endphp
        <x-lazy::context-menu.item
            :href="$item['href'] ?? null"
            :navigate="(bool) ($item['navigate'] ?? false)"
            :variant="$variant"
            :description="$item['description'] ?? null"
            :kbd="$item['kbd'] ?? $item['shortcut'] ?? null"
            :checked="$item['checked'] ?? null"
            :keep-open="$keepOpen"
            :disabled="(bool) ($item['disabled'] ?? false)"
            {{ $itemBag }}
        >
            @if (! empty($item['icon']))
                <x-slot:icon>{!! $item['icon'] !!}</x-slot:icon>
            @endif
            {{ $item['label'] ?? $item['text'] ?? $item['title'] ?? '' }}
        </x-lazy::context-menu.item>
    @endif
@endforeach
