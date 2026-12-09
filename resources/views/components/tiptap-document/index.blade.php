@props([
    'id' => null,
    'name' => null,
    'value' => null,
    'filename' => 'document',
    'placeholder' => 'Start writing your document...',
    'pageFormat' => 'A4',
    'orientation' => 'portrait',
    'margins' => ['top' => 2.54, 'right' => 2.54, 'bottom' => 2.54, 'left' => 2.54],
    'headerLeft' => '',
    'headerRight' => '',
    'footerLeft' => '',
    'footerCenter' => '',
    'footerRight' => '',
    'uploadUrl' => null,
    'imageMode' => null,
    'maxImageSize' => 5,
    'uploadField' => 'image',
    'height' => '760px',
    'allowImportDocx' => true,
    'allowExportDocx' => true,
    'allowExportPdf' => true,
    'disabled' => false,
    'readonly' => false,
])

@php
    $docId = $id ?? $attributes->get('id') ?? 'lazy-doc-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $initialValue = $slot->isNotEmpty() ? trim((string) $slot) : (string) ($value ?? '');

    $formats = \LazyUI\Support\TiptapDocument::PAGE_FORMATS;
    $resolvedFormat = array_key_exists($pageFormat, $formats) ? $pageFormat : 'A4';
    $resolvedOrientation = $orientation === 'landscape' ? 'landscape' : 'portrait';
    $formatSpec = $formats[$resolvedFormat];

    $widthCm = $resolvedOrientation === 'landscape' ? $formatSpec['heightCm'] : $formatSpec['widthCm'];
    $heightCm = $resolvedOrientation === 'landscape' ? $formatSpec['widthCm'] : $formatSpec['heightCm'];

    $mTop = (float) ($margins['top'] ?? 2.54);
    $mRight = (float) ($margins['right'] ?? 2.54);
    $mBottom = (float) ($margins['bottom'] ?? 2.54);
    $mLeft = (float) ($margins['left'] ?? 2.54);

    $resolvedImageMode = in_array($imageMode, ['both', 'upload', 'url'], true)
        ? $imageMode
        : (filled($uploadUrl) ? 'both' : 'url');

    $docConfig = [
        'filename' => (string) $filename,
        'placeholder' => (string) $placeholder,
        'editable' => ! $disabled && ! $readonly,
        'pageFormat' => $resolvedFormat,
        'orientation' => $resolvedOrientation,
        'unit' => 'cm',
        'margins' => ['top' => $mTop, 'right' => $mRight, 'bottom' => $mBottom, 'left' => $mLeft],
        'pageGap' => 16,
        'paperColor' => '#ffffff',
        'headerLeft' => (string) $headerLeft,
        'headerRight' => (string) $headerRight,
        'footerLeft' => (string) $footerLeft,
        'footerCenter' => (string) $footerCenter,
        'footerRight' => (string) $footerRight,
        'headerDistance' => 1.25,
        'footerDistance' => 1.25,
        'differentFirstPage' => false,
        'differentOddEven' => false,
        'uploadUrl' => filled($uploadUrl) ? (string) $uploadUrl : null,
        'imageMode' => $resolvedImageMode,
        'maxImageSize' => max(1, (int) $maxImageSize),
        'uploadField' => (string) $uploadField,
        'formats' => $formats,
    ];

    $btnClass = 'lazy-doc-btn';
@endphp

<div
    id="{{ $docId }}"
    data-lazy-tiptap-doc
    data-doc-config='@json($docConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)'
    {{ $attributes->only('class')->class(['lazy-doc lazy-surface relative flex w-full flex-col overflow-hidden rounded-xl bg-card']) }}
    style="height: {{ $height }};"
>
    {{-- Top Document Toolbar --}}
    @if (! $readonly)
        <div
            data-doc-toolbar
            role="toolbar"
            aria-label="Document formatting toolbar"
            class="lazy-doc-toolbar relative flex shrink-0 items-center gap-1 border-b border-subtle/80 bg-card px-2.5 py-1.5"
        >
            <div class="lazy-doc-toolbar-scroll flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-x-auto">
                {{-- Zoom --}}
                <div class="flex shrink-0 items-center gap-0.5">
                    <button type="button" data-doc-zoom="-10" title="Zoom out" aria-label="Zoom out" class="{{ $btnClass }}">
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" x2="19" y1="12" y2="12" /></svg>
                    </button>
                    <button type="button" data-doc-zoom="reset" title="Reset zoom to 100%" class="{{ $btnClass }} px-1.5 font-mono text-xs tabular-nums">
                        <span data-doc-zoom-label>100%</span>
                    </button>
                    <button type="button" data-doc-zoom="10" title="Zoom in" aria-label="Zoom in" class="{{ $btnClass }}">
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" /></svg>
                    </button>
                </div>

                <span class="mx-1 h-4 w-px shrink-0 bg-subtle" aria-hidden="true"></span>

                {{-- Text / Heading Dropdown --}}
                <div class="relative shrink-0" data-doc-dropdown="heading">
                    <button type="button" data-doc-dropdown-trigger="heading" title="Text style" aria-expanded="false" class="{{ $btnClass }} justify-between gap-2 px-2 text-xs font-medium min-w-19">
                        <span data-doc-heading-label class="truncate">Text</span>
                        <svg class="size-3 shrink-0 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="heading" hidden class="lazy-doc-menu">
                        <button type="button" data-doc-cmd="paragraph" class="lazy-doc-menu-item">
                            <span class="w-5 font-mono text-[11px] text-muted">T</span>
                            <span>Text</span>
                        </button>
                        <button type="button" data-doc-cmd="heading:1" class="lazy-doc-menu-item">
                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H1</span>
                            <span class="font-semibold">Heading 1</span>
                        </button>
                        <button type="button" data-doc-cmd="heading:2" class="lazy-doc-menu-item">
                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H2</span>
                            <span class="font-medium">Heading 2</span>
                        </button>
                        <button type="button" data-doc-cmd="heading:3" class="lazy-doc-menu-item">
                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H3</span>
                            <span>Heading 3</span>
                        </button>
                        <button type="button" data-doc-cmd="heading:4" class="lazy-doc-menu-item">
                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H4</span>
                            <span>Heading 4</span>
                        </button>
                    </div>
                </div>

                {{-- Font Family Dropdown (with live search) --}}
                <div class="relative shrink-0" data-doc-dropdown="font">
                    <button type="button" data-doc-dropdown-trigger="font" title="Font family" aria-expanded="false" class="{{ $btnClass }} justify-between gap-1.5 px-2 text-xs font-medium max-w-30">
                        <span data-doc-font-label class="truncate">Default</span>
                        <svg class="size-3 shrink-0 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="font" hidden class="lazy-doc-font-menu">
                        <div class="p-1.5">
                            <input
                                type="text"
                                data-doc-font-search
                                placeholder="Search fonts"
                                class="h-7 w-full rounded-lg border border-subtle bg-elevated/60 px-2.5 text-xs text-primary placeholder:text-muted focus:border-accent focus:outline-none"
                            >
                        </div>
                        <div class="max-h-64 overflow-y-auto px-1 pb-1.5">
                            @foreach (\LazyUI\Support\TiptapDocument::FONT_GROUPS as $groupName => $fonts)
                                <div data-doc-font-group class="mt-1 first:mt-0">
                                    <div class="px-2 py-1 text-[10px] font-semibold tracking-wide text-muted uppercase">{{ $groupName }}</div>
                                    @foreach ($fonts as $font)
                                        <button
                                            type="button"
                                            data-doc-font="{{ $font['value'] }}"
                                            data-doc-font-name="{{ $font['label'] }}"
                                            class="lazy-doc-menu-item flex-col items-start gap-0 py-1.5"
                                        >
                                            <span class="text-xs font-medium text-primary" @if ($font['value']) style="font-family: {{ $font['value'] }}" @endif>{{ $font['label'] }}</span>
                                            <span class="text-[10px] text-muted">{{ $font['subtitle'] }}</span>
                                        </button>
                                    @endforeach
                                </div>
                            @endforeach
                        </div>
                    </div>
                </div>

                {{-- Font Size Dropdown --}}
                <div class="relative shrink-0" data-doc-dropdown="size">
                    <button type="button" data-doc-dropdown-trigger="size" title="Font size" aria-expanded="false" class="{{ $btnClass }} gap-1 px-2 font-mono text-xs tabular-nums">
                        <span data-doc-size-label>16</span>
                        <svg class="size-3 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="size" hidden class="lazy-doc-size-menu">
                        <button type="button" data-doc-size="" class="lazy-doc-menu-item justify-center text-xs">Default</button>
                        @foreach (\LazyUI\Support\TiptapDocument::FONT_SIZES as $size)
                            <button type="button" data-doc-size="{{ $size }}px" class="lazy-doc-menu-item justify-center font-mono text-xs tabular-nums">{{ $size }}</button>
                        @endforeach
                    </div>
                </div>

                <span class="mx-1 h-4 w-px shrink-0 bg-subtle" aria-hidden="true"></span>

                {{-- Inline Marks --}}
                <button type="button" data-doc-cmd="bold" title="Bold (Ctrl+B)" aria-label="Bold" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" /></svg>
                </button>
                <button type="button" data-doc-cmd="italic" title="Italic (Ctrl+I)" aria-label="Italic" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" x2="10" y1="4" y2="4" /><line x1="14" x2="5" y1="20" y2="20" /><line x1="15" x2="9" y1="4" y2="20" /></svg>
                </button>
                <button type="button" data-doc-cmd="underline" title="Underline (Ctrl+U)" aria-label="Underline" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v6a6 6 0 0 0 12 0V4" /><line x1="4" x2="20" y1="20" y2="20" /></svg>
                </button>
                <button type="button" data-doc-cmd="strike" title="Strikethrough" aria-label="Strikethrough" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4" /><path d="M14 12a4 4 0 0 1 0 8H6" /><line x1="4" x2="20" y1="12" y2="12" /></svg>
                </button>
                <button type="button" data-doc-cmd="code" title="Inline Code" aria-label="Inline Code" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 16 4-4-4-4" /><path d="m6 8-4 4 4 4" /><path d="m14.5 4-5 16" /></svg>
                </button>

                {{-- Text Color Popover --}}
                <div class="relative shrink-0" data-doc-dropdown="color">
                    <button type="button" data-doc-dropdown-trigger="color" title="Text color" aria-label="Text color" aria-expanded="false" class="{{ $btnClass }} gap-0.5 px-1.5">
                        <span class="relative inline-flex flex-col items-center leading-none">
                            <span class="text-xs font-semibold">A</span>
                            <span data-doc-color-bar class="mt-0.5 h-0.5 w-3 rounded-full bg-current"></span>
                        </span>
                        <svg class="size-2.5 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="color" hidden class="lazy-doc-swatch-popover">
                        @foreach (\LazyUI\Support\TiptapDocument::TEXT_COLORS as $swatch)
                            <button
                                type="button"
                                data-doc-color="{{ $swatch['color'] }}"
                                title="{{ $swatch['label'] }}"
                                aria-label="Color {{ $swatch['label'] }}"
                                class="lazy-doc-swatch"
                            >
                                <span class="size-4 rounded-full border border-black/15" style="background-color: {{ $swatch['color'] }}"></span>
                            </button>
                        @endforeach
                        <span class="mx-0.5 h-4 w-px bg-subtle" aria-hidden="true"></span>
                        <button type="button" data-doc-color="unset" title="Reset color" aria-label="Reset color" class="lazy-doc-swatch text-muted hover:text-primary">
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9" /><path d="m4.9 4.9 14.2 14.2" /></svg>
                        </button>
                    </div>
                </div>

                {{-- Link Popover --}}
                <div class="relative shrink-0" data-doc-dropdown="link">
                    <button type="button" data-doc-dropdown-trigger="link" title="Link" aria-label="Link" aria-expanded="false" class="{{ $btnClass }}">
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="link" hidden class="lazy-doc-link-popover">
                        <input
                            type="url"
                            data-doc-link-input
                            placeholder="Paste a link..."
                            class="h-7 w-48 bg-transparent px-2 text-xs text-primary placeholder:text-muted focus:outline-none sm:w-56"
                        >
                        <button type="button" data-doc-link-apply title="Apply link" aria-label="Apply link" class="lazy-doc-popover-icon">
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 10 4 15 9 20" /><path d="M20 4v7a4 4 0 0 1-4 4H4" /></svg>
                        </button>
                        <span class="mx-0.5 h-4 w-px bg-subtle" aria-hidden="true"></span>
                        <a data-doc-link-open href="#" target="_blank" rel="noopener noreferrer" title="Open link" class="lazy-doc-popover-icon data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-35" data-disabled="true">
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></svg>
                        </a>
                        <button type="button" data-doc-link-unset title="Remove link" aria-label="Remove link" class="lazy-doc-popover-icon hover:text-danger">
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                        </button>
                    </div>
                </div>

                <span class="mx-1 h-4 w-px shrink-0 bg-subtle" aria-hidden="true"></span>

                {{-- Media & Structure --}}
                <button type="button" data-doc-cmd="image" title="Insert Image" aria-label="Insert Image" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5h6" /><path d="M19 2v6" /><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /><circle cx="9" cy="9" r="2" /></svg>
                </button>
                <button type="button" data-doc-cmd="blockquote" title="Blockquote" aria-label="Blockquote" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6v12" /><path d="M10 7h7" /><path d="M10 12h10" /><path d="M10 17h5" /></svg>
                </button>
                <button type="button" data-doc-cmd="bulletList" title="Bullet List" aria-label="Bullet List" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" x2="21" y1="6" y2="6" /><line x1="8" x2="21" y1="12" y2="12" /><line x1="8" x2="21" y1="18" y2="18" /><circle cx="3.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="3.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="3.5" cy="18" r="1" fill="currentColor" stroke="none" /></svg>
                </button>
                <button type="button" data-doc-cmd="orderedList" title="Ordered List" aria-label="Ordered List" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" x2="21" y1="6" y2="6" /><line x1="10" x2="21" y1="12" y2="12" /><line x1="10" x2="21" y1="18" y2="18" /><path d="M4 6h1v4" /><path d="M4 10h2" /><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></svg>
                </button>

                {{-- Align Dropdown --}}
                <div class="relative shrink-0" data-doc-dropdown="align">
                    <button type="button" data-doc-dropdown-trigger="align" title="Text alignment" aria-label="Text alignment" aria-expanded="false" class="{{ $btnClass }} gap-0.5 px-1.5">
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="21" x2="3" y1="6" y2="6" /><line x1="15" x2="3" y1="12" y2="12" /><line x1="17" x2="3" y1="18" y2="18" /></svg>
                        <svg class="size-2.5 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="align" hidden class="lazy-doc-menu min-w-34">
                        <button type="button" data-doc-cmd="align:left" class="lazy-doc-menu-item">Align Left</button>
                        <button type="button" data-doc-cmd="align:center" class="lazy-doc-menu-item">Align Center</button>
                        <button type="button" data-doc-cmd="align:right" class="lazy-doc-menu-item">Align Right</button>
                        <button type="button" data-doc-cmd="align:justify" class="lazy-doc-menu-item">Justify</button>
                    </div>
                </div>

                {{-- Table Grid Picker --}}
                <div class="relative shrink-0" data-doc-dropdown="table">
                    <button type="button" data-doc-dropdown-trigger="table" title="Insert Table" aria-label="Insert Table" aria-expanded="false" class="{{ $btnClass }}">
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M3 15h18" /><path d="M9 3v18" /><path d="M15 3v18" /></svg>
                    </button>
                    <div data-doc-dropdown-menu="table" hidden class="lazy-doc-table-popover">
                        <div class="flex items-center justify-between gap-2 pb-2">
                            <span class="text-xs font-medium text-primary">Insert table</span>
                            <span data-doc-table-label class="font-mono text-[11px] text-muted tabular-nums">3 × 3</span>
                        </div>
                        <div class="lazy-doc-table-grid">
                            @for ($r = 1; $r <= 6; $r++)
                                @for ($c = 1; $c <= 6; $c++)
                                    <button
                                        type="button"
                                        data-doc-table-cell
                                        data-row="{{ $r }}"
                                        data-col="{{ $c }}"
                                        data-active="{{ $r <= 3 && $c <= 3 ? 'true' : 'false' }}"
                                        aria-label="Insert {{ $r }} by {{ $c }} table"
                                        class="lazy-doc-table-cell"
                                    ></button>
                                @endfor
                            @endfor
                        </div>
                    </div>
                </div>

                {{-- Page Break --}}
                <button type="button" data-doc-cmd="pageBreak" title="Insert Page Break" aria-label="Insert Page Break" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h4" /><path d="M10 12h4" /><path d="M16 12h4" /><path d="M5 4v4h14V4" /><path d="M5 20v-4h14v4" /></svg>
                </button>
            </div>

            {{-- Right Document Utilities --}}
            <div class="flex shrink-0 items-center gap-0.5 border-l border-subtle/80 pl-1.5">
                {{-- Document Settings Drawer Toggle --}}
                <button type="button" data-doc-toggle-settings title="Document settings" aria-label="Document settings" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><circle cx="12" cy="14" r="2.25" /></svg>
                </button>

                {{-- Open / Download Menu --}}
                @if ($allowImportDocx || $allowExportDocx || $allowExportPdf)
                    <div class="relative" data-doc-dropdown="file">
                        <button type="button" data-doc-dropdown-trigger="file" title="Import & Export" aria-label="Import & Export" aria-expanded="false" class="{{ $btnClass }} gap-0.5 px-1.5">
                            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><path d="M12 18v-6" /><path d="m9 15 3 3 3-3" /></svg>
                            <svg class="size-2.5 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                        </button>
                        <div data-doc-dropdown-menu="file" hidden class="lazy-doc-menu min-w-46">
                            @if ($allowImportDocx)
                                <div class="px-2 py-1 text-[10px] font-semibold tracking-wide text-muted uppercase">Open</div>
                                <button type="button" data-doc-action="import-docx" class="lazy-doc-menu-item">
                                    <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" x2="12" y1="3" y2="15" /></svg>
                                    <span>Import DOCX</span>
                                </button>
                                <button type="button" data-doc-action="reset-demo" class="lazy-doc-menu-item">
                                    <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                                    <span>Reset document</span>
                                </button>
                            @endif

                            @if ($allowExportDocx || $allowExportPdf)
                                <div class="my-1 h-px bg-subtle/80"></div>
                                <div class="px-2 py-1 text-[10px] font-semibold tracking-wide text-muted uppercase">Download</div>
                                @if ($allowExportDocx)
                                    <button type="button" data-doc-action="export-docx" class="lazy-doc-menu-item">
                                        <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                                        <span>Download DOCX</span>
                                    </button>
                                @endif
                                @if ($allowExportPdf)
                                    <button type="button" data-doc-action="export-pdf" class="lazy-doc-menu-item">
                                        <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect width="12" height="8" x="6" y="14" /></svg>
                                        <span>Download PDF</span>
                                    </button>
                                @endif
                            @endif
                        </div>
                        <input type="file" data-doc-import-input accept=".docx" hidden>
                    </div>
                @endif

                {{-- Split Word Preview Toggle --}}
                <button type="button" data-doc-toggle-split title="Toggle side-by-side preview" aria-label="Toggle side-by-side preview" class="{{ $btnClass }}">
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><line x1="12" x2="12" y1="3" y2="21" /></svg>
                </button>

                {{-- Fullscreen Toggle --}}
                <button type="button" data-doc-cmd="fullscreen" title="Toggle Fullscreen" aria-label="Toggle Fullscreen" class="{{ $btnClass }}">
                    <svg data-doc-fs-enter class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>
                    <svg data-doc-fs-exit class="hidden size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>
                </button>
            </div>
        </div>

        {{-- Contextual Table Bar --}}
        <div data-doc-table-bar hidden class="flex shrink-0 flex-wrap items-center gap-1 border-b border-subtle/80 bg-elevated/50 px-3 py-1 text-[11px]">
            <span class="mr-1 font-medium text-muted">Table:</span>
            <button type="button" data-doc-table-cmd="addRowBefore" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Row Above</button>
            <button type="button" data-doc-table-cmd="addRowAfter" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Row Below</button>
            <button type="button" data-doc-table-cmd="addColumnBefore" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Col Left</button>
            <button type="button" data-doc-table-cmd="addColumnAfter" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Col Right</button>
            <button type="button" data-doc-table-cmd="toggleHeaderRow" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">Header</button>
            <button type="button" data-doc-table-cmd="deleteRow" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-danger">− Row</button>
            <button type="button" data-doc-table-cmd="deleteColumn" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-danger">− Col</button>
            <button type="button" data-doc-table-cmd="deleteTable" class="ml-auto h-6 cursor-pointer rounded px-2 font-medium text-danger hover:bg-elevated">Delete Table</button>
        </div>
    @endif

        <div data-doc-notice hidden class="lazy-doc-notice shrink-0 border-b border-subtle/80 px-3 py-1.5 text-xs"></div>

        {{-- Main Workspace (Editor Paper + Optional Split Preview + Optional Right Settings Drawer) --}}
    <div class="relative flex min-h-0 flex-1 overflow-hidden">
        <div
            data-doc-workspace
            class="lazy-doc-workspace flex min-w-0 flex-1 overflow-auto p-6 sm:p-8"
            style="--doc-w-cm: {{ $widthCm }}; --doc-h-cm: {{ $heightCm }}; --doc-mt: {{ $mTop }}cm; --doc-mr: {{ $mRight }}cm; --doc-mb: {{ $mBottom }}cm; --doc-ml: {{ $mLeft }}cm; --doc-header-dist: 1.25cm; --doc-footer-dist: 1.25cm; --doc-zoom: 1; --doc-paper-bg: #ffffff;"
        >
            <div class="lazy-doc-panes mx-auto flex w-max gap-6">
                {{-- Left Pane: Editable Paper --}}
                <div class="flex flex-col items-center">
                    <span data-doc-split-badge hidden class="mb-2.5 rounded-md bg-elevated/90 px-2.5 py-0.5 text-[11px] font-medium text-secondary">Tiptap editor</span>
                    <div class="lazy-doc-zoom-wrap">
                        <div data-doc-paper class="lazy-doc-paper">
                            {{-- Interactive Page Header Zone --}}
                            <div data-doc-header-zone class="lazy-doc-header-zone" title="Click to edit page header">
                                <div class="lazy-doc-hf-row">
                                    <div
                                        data-doc-hf-editable="headerLeft"
                                        data-doc-header-left
                                        data-placeholder="Header left..."
                                        class="lazy-doc-hf-slot text-left"
                                    >{{ $headerLeft }}</div>
                                    <div
                                        data-doc-hf-editable="headerRight"
                                        data-doc-header-right
                                        data-placeholder="Header right..."
                                        class="lazy-doc-hf-slot text-right"
                                    >{{ $headerRight }}</div>
                                </div>
                                <div data-doc-header-chrome class="lazy-doc-hf-chrome">
                                    <span class="lazy-doc-hf-pill">Page header</span>
                                    <button type="button" data-doc-exit-hf aria-label="Close header editing" class="lazy-doc-hf-close">
                                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                    </button>
                                </div>
                            </div>

                            {{-- Main Document Body --}}
                            <div class="lazy-doc-body-zone">
                                <div wire:ignore data-doc-content class="lazy-doc-content"></div>
                            </div>

                            {{-- Interactive Page Footer Zone --}}
                            <div data-doc-footer-zone class="lazy-doc-footer-zone" title="Click to edit page footer">
                                <div data-doc-footer-chrome class="lazy-doc-hf-chrome lazy-doc-hf-chrome-footer">
                                    <span class="lazy-doc-hf-pill">Page footer</span>
                                    <button type="button" data-doc-exit-hf aria-label="Close footer editing" class="lazy-doc-hf-close">
                                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                    </button>
                                </div>
                                <div class="lazy-doc-hf-row lazy-doc-hf-row-3">
                                    <div
                                        data-doc-hf-editable="footerLeft"
                                        data-doc-footer-left
                                        data-placeholder="Footer left..."
                                        class="lazy-doc-hf-slot text-left"
                                    >{{ $footerLeft }}</div>
                                    <div
                                        data-doc-hf-editable="footerCenter"
                                        data-doc-footer-center
                                        data-placeholder="Center..."
                                        class="lazy-doc-hf-slot text-center"
                                    >{{ $footerCenter }}</div>
                                    <div
                                        data-doc-hf-editable="footerRight"
                                        data-doc-footer-right
                                        data-placeholder="Page..."
                                        class="lazy-doc-hf-slot text-right"
                                    >{{ $footerRight }}</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {{-- Right Pane: Live Document / Word Preview (shown in Split mode) --}}
                <div data-doc-preview-pane hidden class="flex flex-col items-center">
                    <div class="mb-2.5 flex items-center gap-2">
                        <span class="rounded-md bg-elevated/90 px-2.5 py-0.5 text-[11px] font-medium text-secondary">Document preview</span>
                        @if ($allowExportDocx)
                            <button type="button" data-doc-action="export-docx" class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-md bg-accent px-2 text-[11px] font-medium text-accent-foreground transition-opacity hover:opacity-90">
                                <span>Export DOCX</span>
                                <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" x2="12" y1="15" y2="3" /></svg>
                            </button>
                        @endif
                    </div>
                    <div class="lazy-doc-zoom-wrap">
                        <div class="lazy-doc-paper lazy-doc-paper-preview">
                            <div data-doc-preview-header class="lazy-doc-paper-header" @if (! $headerLeft && ! $headerRight) hidden @endif>
                                <span data-doc-preview-header-left>{{ $headerLeft }}</span>
                                <span data-doc-preview-header-right>{{ $headerRight }}</span>
                            </div>
                            <div data-doc-preview-body class="lazy-doc-content lazy-doc-preview-body"></div>
                            <div data-doc-preview-footer class="lazy-doc-paper-footer" @if (! $footerLeft && ! $footerCenter && ! $footerRight) hidden @endif>
                                <span data-doc-preview-footer-left>{{ $footerLeft }}</span>
                                <span data-doc-preview-footer-center>{{ $footerCenter }}</span>
                                <span data-doc-preview-footer-right>{{ $footerRight }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {{-- Right Document Settings Drawer --}}
        @if (! $readonly)
            <aside data-doc-settings hidden class="lazy-doc-settings flex w-72 shrink-0 flex-col border-l border-subtle/80 bg-card text-xs">
                <div class="flex items-center justify-between border-b border-subtle/80 px-3 py-2">
                    <div class="inline-flex items-center gap-1 rounded-lg bg-elevated/70 p-0.5">
                        <button type="button" data-doc-settings-tab="document" data-active="true" class="lazy-doc-tab">Document</button>
                        <button type="button" data-doc-settings-tab="headers" data-active="false" class="lazy-doc-tab">Headers &amp; footers</button>
                    </div>
                    <button type="button" data-doc-toggle-settings aria-label="Close settings" class="lazy-doc-popover-icon">
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                    </button>
                </div>

                {{-- Tab 1: Document Page Setup --}}
                <div data-doc-settings-panel="document" class="flex-1 space-y-5 overflow-y-auto p-3.5">
                    <div class="space-y-2.5">
                        <p class="font-semibold text-primary">Page format</p>
                        <div class="grid grid-cols-2 gap-2">
                            <select data-doc-setting="pageFormat" class="lazy-doc-field">
                                @foreach ($formats as $key => $fmt)
                                    <option value="{{ $key }}" @selected($key === $resolvedFormat)>{{ $fmt['label'] }}</option>
                                @endforeach
                            </select>
                            <select data-doc-setting="unit" class="lazy-doc-field">
                                <option value="cm" selected>Centimeter</option>
                                <option value="mm">Millimeter</option>
                            </select>
                        </div>

                        <div class="grid grid-cols-2 gap-2">
                            <label class="space-y-1">
                                <span class="text-[11px] text-muted">Width</span>
                                <div class="lazy-doc-unit-field">
                                    <input type="text" data-doc-width-display readonly value="{{ $widthCm }}" class="w-full bg-transparent text-xs text-primary focus:outline-none">
                                    <span data-doc-unit-label class="text-[11px] text-muted">cm</span>
                                </div>
                            </label>
                            <label class="space-y-1">
                                <span class="text-[11px] text-muted">Height</span>
                                <div class="lazy-doc-unit-field">
                                    <input type="text" data-doc-height-display readonly value="{{ $heightCm }}" class="w-full bg-transparent text-xs text-primary focus:outline-none">
                                    <span data-doc-unit-label class="text-[11px] text-muted">cm</span>
                                </div>
                            </label>
                        </div>

                        <div class="space-y-1">
                            <span class="text-[11px] text-muted">Orientation</span>
                            <div class="flex items-center gap-1.5">
                                <button type="button" data-doc-orientation="portrait" data-active="{{ $resolvedOrientation === 'portrait' ? 'true' : 'false' }}" title="Portrait" class="{{ $btnClass }} border border-subtle">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="3" width="12" height="18" rx="2" /></svg>
                                </button>
                                <button type="button" data-doc-orientation="landscape" data-active="{{ $resolvedOrientation === 'landscape' ? 'true' : 'false' }}" title="Landscape" class="{{ $btnClass }} border border-subtle">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="12" rx="2" /></svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    <div class="space-y-2.5 border-t border-subtle/80 pt-4">
                        <div class="flex items-center justify-between">
                            <p class="font-semibold text-primary">Page margins</p>
                            <button type="button" data-doc-margin-lock data-active="true" title="Link all margins" class="lazy-doc-popover-icon text-xs">
                                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                            </button>
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            @foreach (['top' => $mTop, 'bottom' => $mBottom, 'left' => $mLeft, 'right' => $mRight] as $side => $val)
                                <label class="space-y-1">
                                    <span class="text-[11px] text-muted capitalize">{{ $side }}</span>
                                    <div class="lazy-doc-unit-field">
                                        <input type="number" step="0.1" min="0.5" max="8" data-doc-margin="{{ $side }}" value="{{ $val }}" class="w-full bg-transparent text-xs text-primary focus:outline-none">
                                        <span data-doc-unit-label class="text-[11px] text-muted">cm</span>
                                    </div>
                                </label>
                            @endforeach
                        </div>
                    </div>

                    <div class="space-y-2.5 border-t border-subtle/80 pt-4">
                        <p class="font-semibold text-primary">Page styling</p>
                        <label class="block space-y-1">
                            <span class="text-[11px] text-muted">Paper background</span>
                            <select data-doc-setting="paperColor" class="lazy-doc-field w-full">
                                <option value="#ffffff" selected>Default (White)</option>
                                <option value="#fdfbf7">Warm Paper</option>
                                <option value="#f8fafc">Cool Tint</option>
                            </select>
                        </label>
                    </div>
                </div>

                {{-- Tab 2: Headers & Footers (matching Tiptap DOCX reference) --}}
                <div data-doc-settings-panel="headers" hidden class="flex flex-1 flex-col overflow-hidden">
                    <div class="flex-1 space-y-5 overflow-y-auto p-3.5">
                        {{-- Layout checkboxes --}}
                        <div class="space-y-2">
                            <p class="font-semibold text-primary">Layout</p>
                            <label class="flex cursor-pointer items-center gap-2 text-xs text-secondary select-none hover:text-primary">
                                <input type="checkbox" data-doc-hf-opt="differentFirstPage" class="lazy-doc-checkbox">
                                <span>Different first page</span>
                            </label>
                            <label class="flex cursor-pointer items-center gap-2 text-xs text-secondary select-none hover:text-primary">
                                <input type="checkbox" data-doc-hf-opt="differentOddEven" class="lazy-doc-checkbox">
                                <span>Different odd and even pages</span>
                            </label>
                        </div>

                        {{-- Distance to page edge --}}
                        <div class="space-y-2.5 border-t border-subtle/80 pt-4">
                            <p class="font-semibold text-primary">Distance to page edge</p>
                            <label class="block space-y-1">
                                <span class="text-[11px] text-muted">Header distance from top</span>
                                <div class="lazy-doc-unit-field">
                                    <input type="number" step="0.05" min="0.4" max="5" data-doc-hf-dist="headerDistance" value="1.25" class="w-full bg-transparent text-xs text-primary focus:outline-none">
                                    <span data-doc-unit-label class="text-[11px] text-muted">cm</span>
                                </div>
                            </label>
                            <label class="block space-y-1">
                                <span class="text-[11px] text-muted">Footer distance from bottom</span>
                                <div class="lazy-doc-unit-field">
                                    <input type="number" step="0.05" min="0.4" max="5" data-doc-hf-dist="footerDistance" value="1.25" class="w-full bg-transparent text-xs text-primary focus:outline-none">
                                    <span data-doc-unit-label class="text-[11px] text-muted">cm</span>
                                </div>
                            </label>
                        </div>

                        {{-- Page numbers --}}
                        <div class="space-y-1.5 border-t border-subtle/80 pt-4">
                            <p class="font-semibold text-primary">Page numbers</p>
                            <button type="button" data-doc-insert-token="page" class="lazy-doc-menu-item px-2 py-1.5">
                                <span class="w-5 font-mono text-xs text-muted">#</span>
                                <span>Insert page number</span>
                            </button>
                            <button type="button" data-doc-insert-token="pages" class="lazy-doc-menu-item px-2 py-1.5">
                                <span class="w-5 font-mono text-xs text-muted">##</span>
                                <span>Insert total pages</span>
                            </button>
                        </div>
                    </div>

                    {{-- Pinned Bottom Header / Footer Mode Switcher --}}
                    <div class="border-t border-subtle/80 p-2.5">
                        <div class="grid grid-cols-2 gap-1 rounded-lg bg-elevated/70 p-0.5">
                            <button type="button" data-doc-edit-region="header" data-active="false" class="lazy-doc-tab w-full">Header</button>
                            <button type="button" data-doc-edit-region="footer" data-active="false" class="lazy-doc-tab w-full">Footer</button>
                        </div>
                    </div>
                </div>
            </aside>
        @endif
    </div>

    <textarea
        id="{{ $docId }}-input"
        data-lazy-doc-input
        @if ($name) name="{{ $name }}" @endif
        @disabled($disabled)
        @readonly($readonly)
        tabindex="-1"
        aria-hidden="true"
        {{ $attributes->except(['class', 'id', 'value'])->class(['sr-only']) }}
    >{{ $initialValue }}</textarea>
</div>
