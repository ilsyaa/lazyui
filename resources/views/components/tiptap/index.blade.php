@props([
    'id' => null,
    'name' => null,
    'label' => null,
    'labelTrailing' => null,
    'hint' => null,
    'error' => null,
    'value' => null,
    'placeholder' => 'Start writing...',
    'preset' => 'standard',
    'tools' => null,
    'exclude' => [],
    'codeLanguages' => null,
    'toolbar' => true,
    'uploadUrl' => null,
    'imageMode' => null,
    'maxImageSize' => 5,
    'uploadField' => 'image',
    'aiUrl' => null,
    'aiActions' => null,
    'container' => null,
    'minHeight' => '220px',
    'maxHeight' => null,
    'maxlength' => null,
    'showCount' => false,
    'invalid' => false,
    'disabled' => false,
    'readonly' => false,
    'required' => false,
])

@php
    $resolvedError = $error;
    if ($resolvedError === null && $name && isset($errors) && $errors->has($name)) {
        $resolvedError = $errors->first($name);
    }

    $isInvalid = $invalid || filled($resolvedError);
    $editorId = $id ?? $attributes->get('id') ?? 'lazy-tiptap-' . \Illuminate\Support\Str::lower(\Illuminate\Support\Str::random(8));
    $initialValue = $slot->isNotEmpty() ? trim((string) $slot) : (string) ($value ?? '');

    $enabledTools = \LazyUI\Support\Tiptap::resolveTools(
        preset: (string) $preset,
        tools: is_array($tools) ? $tools : null,
        exclude: is_array($exclude) ? $exclude : [],
    );

    $has = static fn (string $tool): bool => in_array($tool, $enabledTools, true);

    $listTools = array_values(array_filter(['bulletList', 'orderedList', 'taskList'], $has));

    // Exact Simple Editor toolbar grouping
    $mainGroups = array_values(array_filter([
        array_values(array_filter(['undo', 'redo'], $has)),
        array_values(array_filter([
            $has('heading') ? 'headingDropdown' : null,
            $listTools !== [] ? 'listDropdown' : null,
            $has('blockquote') ? 'blockquote' : null,
            $has('codeBlock') ? 'codeBlock' : null,
        ])),
        array_values(array_filter(['bold', 'italic', 'strike', 'code', 'underline', 'highlight', 'link'], $has)),
        array_values(array_filter(['superscript', 'subscript'], $has)),
        $has('align') ? ['align'] : [],
        array_values(array_filter(['image', 'table', 'horizontalRule', 'clearFormat'], $has)),
    ], static fn (array $g): bool => $g !== []));

    $hasAi = $has('ai') && (filled($aiUrl) || (is_array($tools) && in_array('ai', $tools, true)));
    $hasSearch = $has('search');
    $hasFullscreen = $has('fullscreen');

    $defaultAiActions = [
        'Proofread',
        'Improve writing',
        'Make shorter',
        'Make longer',
        'Summarize',
    ];

    $resolvedAiActions = is_array($aiActions) && $aiActions !== []
        ? array_values(array_filter(array_map(static fn (mixed $v): string => trim((string) $v), $aiActions), static fn (string $v): bool => $v !== ''))
        : $defaultAiActions;

    $defaultCodeLanguages = [
        'php',
        'blade',
        'html',
        'css',
        'javascript',
        'typescript',
        'json',
        'sql',
        'bash',
        'yaml',
        'python',
        'go',
        'rust',
        'java',
        'markdown',
    ];

    $resolvedCodeLanguages = is_array($codeLanguages) && $codeLanguages !== []
        ? array_values(array_filter(array_map(static fn (mixed $v): string => strtolower(trim((string) $v)), $codeLanguages), static fn (string $v): bool => $v !== ''))
        : $defaultCodeLanguages;

    $resolvedImageMode = in_array($imageMode, ['both', 'upload', 'url'], true)
        ? $imageMode
        : (filled($uploadUrl) ? 'both' : 'url');

    $containerMaxWidth = match ($container) {
        null, '' => null,
        'prose' => '48rem',
        'sm' => '42rem',
        'md' => '56rem',
        'lg' => '64rem',
        'xl' => '80rem',
        '2xl' => '1440px',
        'wide' => '1600px',
        'full' => 'none',
        default => (string) $container,
    };

    $highlightSwatches = [
        ['label' => 'Yellow', 'color' => 'rgba(250, 204, 21, 0.34)', 'dot' => '#eab308'],
        ['label' => 'Green', 'color' => 'rgba(74, 222, 128, 0.30)', 'dot' => '#22c55e'],
        ['label' => 'Blue', 'color' => 'rgba(96, 165, 250, 0.32)', 'dot' => '#3b82f6'],
        ['label' => 'Purple', 'color' => 'rgba(192, 132, 252, 0.32)', 'dot' => '#a855f7'],
        ['label' => 'Red', 'color' => 'rgba(248, 113, 113, 0.32)', 'dot' => '#ef4444'],
    ];

    $editorConfig = [
        'tools' => $enabledTools,
        'placeholder' => (string) $placeholder,
        'editable' => ! $disabled && ! $readonly,
        'maxlength' => $maxlength ? (int) $maxlength : null,
        'showCount' => (bool) $showCount,
        'uploadUrl' => filled($uploadUrl) ? (string) $uploadUrl : null,
        'imageMode' => $resolvedImageMode,
        'maxImageSize' => max(1, (int) $maxImageSize),
        'uploadField' => (string) $uploadField,
        'aiUrl' => filled($aiUrl) ? (string) $aiUrl : null,
    ];

    $boxBorderClass = $isInvalid
        ? 'lazy-control lazy-tiptap-surface border-danger focus-within:border-danger'
        : 'lazy-control lazy-tiptap-surface focus-within:border-accent';

    $btnClass = 'lazy-tiptap-btn';
@endphp

<div
    id="{{ $editorId }}"
    data-lazy-tiptap
    data-tiptap-config='@json($editorConfig, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT)'
    {{ $attributes->only('class')->class(['lazy-tiptap w-full']) }}
>
    @if ($label || isset($labelTrailing) || filled($labelTrailing))
        <div class="mb-1.5 flex items-center justify-between gap-2">
            @if ($label)
                <label
                    for="{{ $editorId }}-input"
                    class="text-xs font-medium text-primary"
                >
                    {{ $label }}
                    @if ($required)
                        <span class="text-danger" aria-hidden="true">*</span>
                    @endif
                </label>
            @endif

            @if (isset($labelTrailing))
                <div class="text-xs text-muted">{{ $labelTrailing }}</div>
            @elseif (filled($labelTrailing))
                <span class="text-xs text-muted">{{ $labelTrailing }}</span>
            @endif
        </div>
    @endif

    <div
        @class([
            'lazy-tiptap-box relative flex w-full flex-col rounded-xl transition-[color,background-color,border-color,box-shadow] duration-150',
            $boxBorderClass,
            'opacity-55 pointer-events-none' => $disabled,
            'bg-elevated/35' => $readonly && ! $disabled,
        ])
    >
        @if ($toolbar && ($mainGroups !== [] || $hasSearch || $hasFullscreen) && ! $readonly)
            <div
                data-tiptap-toolbar
                role="toolbar"
                aria-label="Formatting options"
                class="relative flex items-center gap-1 rounded-t-xl border-b border-subtle/80 px-2 py-1.5"
            >
                <div
                    data-tiptap-toolbar-scroll
                    class="lazy-tiptap-toolbar-scroll flex min-w-0 flex-1 flex-nowrap items-center gap-0.5 overflow-x-auto"
                >
                    <div class="mx-auto flex shrink-0 items-center gap-0.5">
                        @foreach ($mainGroups as $groupIndex => $group)
                            @if ($groupIndex > 0)
                                <span class="mx-0.5 h-4 w-px shrink-0 bg-subtle" aria-hidden="true"></span>
                            @endif

                        @foreach ($group as $tool)
                            @if ($tool === 'undo')
                                <button type="button" data-tiptap-cmd="undo" title="Undo (Ctrl+Z)" aria-label="Undo" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11" /></svg>
                                </button>
                            @elseif ($tool === 'redo')
                                <button type="button" data-tiptap-cmd="redo" title="Redo (Ctrl+Y)" aria-label="Redo" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5" /><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5 5.5 5.5 0 0 0 9.5 20H13" /></svg>
                                </button>
                            @elseif ($tool === 'headingDropdown')
                                <div class="relative" data-tiptap-dropdown="heading">
                                    <button type="button" data-tiptap-dropdown-trigger="heading" title="Heading" aria-label="Heading" aria-expanded="false" class="{{ $btnClass }} gap-0.5 px-2 text-[13px] font-semibold">
                                        <span data-tiptap-heading-label>H</span>
                                        <svg class="size-3 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                    </button>
                                    <div data-tiptap-dropdown-menu="heading" hidden class="lazy-tiptap-menu">
                                        <button type="button" data-tiptap-cmd="heading:1" class="lazy-tiptap-menu-item">
                                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H1</span>
                                            <span class="font-semibold">Heading 1</span>
                                        </button>
                                        <button type="button" data-tiptap-cmd="heading:2" class="lazy-tiptap-menu-item">
                                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H2</span>
                                            <span class="font-medium">Heading 2</span>
                                        </button>
                                        <button type="button" data-tiptap-cmd="heading:3" class="lazy-tiptap-menu-item">
                                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H3</span>
                                            <span>Heading 3</span>
                                        </button>
                                        <button type="button" data-tiptap-cmd="heading:4" class="lazy-tiptap-menu-item">
                                            <span class="w-5 font-mono text-[11px] font-semibold text-muted">H4</span>
                                            <span>Heading 4</span>
                                        </button>
                                        <span class="my-0.5 h-px w-full bg-subtle/70" aria-hidden="true"></span>
                                        <button type="button" data-tiptap-cmd="paragraph" class="lazy-tiptap-menu-item">
                                            <span class="w-5 font-mono text-[11px] text-muted">P</span>
                                            <span>Paragraph</span>
                                        </button>
                                    </div>
                                </div>
                            @elseif ($tool === 'listDropdown')
                                <div class="relative" data-tiptap-dropdown="list">
                                    <button type="button" data-tiptap-dropdown-trigger="list" title="Lists" aria-label="Lists" aria-expanded="false" class="{{ $btnClass }} gap-0.5 px-1.5">
                                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" x2="21" y1="6" y2="6" /><line x1="8" x2="21" y1="12" y2="12" /><line x1="8" x2="21" y1="18" y2="18" /><circle cx="3.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="3.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="3.5" cy="18" r="1" fill="currentColor" stroke="none" /></svg>
                                        <svg class="size-3 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                    </button>
                                    <div data-tiptap-dropdown-menu="list" hidden class="lazy-tiptap-menu">
                                        @if ($has('bulletList'))
                                            <button type="button" data-tiptap-cmd="bulletList" class="lazy-tiptap-menu-item">
                                                <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" x2="21" y1="6" y2="6" /><line x1="8" x2="21" y1="12" y2="12" /><line x1="8" x2="21" y1="18" y2="18" /><circle cx="3.5" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="3.5" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="3.5" cy="18" r="1" fill="currentColor" stroke="none" /></svg>
                                                <span>Bullet List</span>
                                            </button>
                                        @endif
                                        @if ($has('orderedList'))
                                            <button type="button" data-tiptap-cmd="orderedList" class="lazy-tiptap-menu-item">
                                                <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="10" x2="21" y1="6" y2="6" /><line x1="10" x2="21" y1="12" y2="12" /><line x1="10" x2="21" y1="18" y2="18" /><path d="M4 6h1v4" /><path d="M4 10h2" /><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" /></svg>
                                                <span>Ordered List</span>
                                            </button>
                                        @endif
                                        @if ($has('taskList'))
                                            <button type="button" data-tiptap-cmd="taskList" class="lazy-tiptap-menu-item">
                                                <svg class="size-3.5 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="6" height="6" rx="1" /><path d="m3 17 2 2 4-4" /><path d="M13 6h8" /><path d="M13 12h8" /><path d="M13 18h8" /></svg>
                                                <span>Task List</span>
                                            </button>
                                        @endif
                                    </div>
                                </div>
                            @elseif ($tool === 'blockquote')
                                <button type="button" data-tiptap-cmd="blockquote" title="Blockquote" aria-label="Blockquote" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6v12" /><path d="M10 7h7" /><path d="M10 12h10" /><path d="M10 17h5" /></svg>
                                </button>
                            @elseif ($tool === 'codeBlock')
                                <div class="relative" data-tiptap-dropdown="codeBlock">
                                    <button type="button" data-tiptap-dropdown-trigger="codeBlock" title="Code Block" aria-label="Code Block" aria-expanded="false" class="{{ $btnClass }} gap-0.5 px-1.5">
                                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 4-3 3 3 3" /><path d="m11 4 3 3-3 3" /><path d="M17 7h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4" /></svg>
                                        <svg class="size-3 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                    </button>
                                    <div data-tiptap-dropdown-menu="codeBlock" hidden class="lazy-tiptap-code-popover">
                                        <div class="lazy-tiptap-link-popover">
                                            <input
                                                type="text"
                                                data-tiptap-code-input
                                                placeholder="Language (php, js, sql)..."
                                                autocomplete="off"
                                                class="h-7 w-44 bg-transparent px-2 text-xs text-primary placeholder:text-muted focus:outline-none sm:w-52"
                                            >
                                            <button type="button" data-tiptap-code-apply title="Apply code block" aria-label="Apply code block" class="lazy-tiptap-popover-icon">
                                                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 10 4 15 9 20" /><path d="M20 4v7a4 4 0 0 1-4 4H4" /></svg>
                                            </button>
                                            <span class="mx-0.5 h-4 w-px bg-subtle" aria-hidden="true"></span>
                                            <button type="button" data-tiptap-code-unset title="Remove code block" aria-label="Remove code block" class="lazy-tiptap-popover-icon hover:text-danger">
                                                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                            </button>
                                        </div>

                                        <div data-tiptap-code-suggestions class="lazy-tiptap-menu max-h-48 overflow-y-auto">
                                            @foreach ($resolvedCodeLanguages as $lang)
                                                <button
                                                    type="button"
                                                    data-tiptap-code-suggestion="{{ $lang }}"
                                                    data-label="{{ $lang }}"
                                                    class="lazy-tiptap-menu-item font-mono text-xs"
                                                >
                                                    <span>{{ $lang }}</span>
                                                </button>
                                            @endforeach
                                        </div>
                                    </div>
                                </div>
                            @elseif ($tool === 'bold')
                                <button type="button" data-tiptap-cmd="bold" title="Bold (Ctrl+B)" aria-label="Bold" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8" /></svg>
                                </button>
                            @elseif ($tool === 'italic')
                                <button type="button" data-tiptap-cmd="italic" title="Italic (Ctrl+I)" aria-label="Italic" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" x2="10" y1="4" y2="4" /><line x1="14" x2="5" y1="20" y2="20" /><line x1="15" x2="9" y1="4" y2="20" /></svg>
                                </button>
                            @elseif ($tool === 'strike')
                                <button type="button" data-tiptap-cmd="strike" title="Strikethrough" aria-label="Strikethrough" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4" /><path d="M14 12a4 4 0 0 1 0 8H6" /><line x1="4" x2="20" y1="12" y2="12" /></svg>
                                </button>
                            @elseif ($tool === 'code')
                                <button type="button" data-tiptap-cmd="code" title="Inline Code" aria-label="Inline Code" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 16 4-4-4-4" /><path d="m6 8-4 4 4 4" /><path d="m14.5 4-5 16" /></svg>
                                </button>
                            @elseif ($tool === 'underline')
                                <button type="button" data-tiptap-cmd="underline" title="Underline (Ctrl+U)" aria-label="Underline" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v6a6 6 0 0 0 12 0V4" /><line x1="4" x2="20" y1="20" y2="20" /></svg>
                                </button>
                            @elseif ($tool === 'highlight')
                                <div class="relative" data-tiptap-dropdown="highlight">
                                    <button type="button" data-tiptap-dropdown-trigger="highlight" title="Highlight" aria-label="Highlight" aria-expanded="false" class="{{ $btnClass }}">
                                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3" /><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" /></svg>
                                    </button>
                                    <div data-tiptap-dropdown-menu="highlight" hidden class="lazy-tiptap-swatch-popover">
                                        @foreach ($highlightSwatches as $swatch)
                                            <button
                                                type="button"
                                                data-tiptap-highlight="{{ $swatch['color'] }}"
                                                title="{{ $swatch['label'] }}"
                                                aria-label="Highlight {{ $swatch['label'] }}"
                                                class="lazy-tiptap-swatch"
                                            >
                                                <span class="size-4 rounded-full" style="background-color: {{ $swatch['dot'] }}"></span>
                                            </button>
                                        @endforeach
                                        <span class="mx-0.5 h-4 w-px bg-subtle" aria-hidden="true"></span>
                                        <button
                                            type="button"
                                            data-tiptap-highlight="unset"
                                            title="Remove highlight"
                                            aria-label="Remove highlight"
                                            class="lazy-tiptap-swatch text-muted hover:text-primary"
                                        >
                                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" /><path d="m4.9 4.9 14.2 14.2" /></svg>
                                        </button>
                                    </div>
                                </div>
                            @elseif ($tool === 'link')
                                <div class="relative" data-tiptap-dropdown="link">
                                    <button type="button" data-tiptap-dropdown-trigger="link" title="Link" aria-label="Link" aria-expanded="false" class="{{ $btnClass }}">
                                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                                    </button>
                                    <div data-tiptap-dropdown-menu="link" hidden class="lazy-tiptap-link-popover">
                                        <input
                                            type="url"
                                            data-tiptap-link-input
                                            placeholder="Paste a link..."
                                            class="h-7 w-48 bg-transparent px-2 text-xs text-primary placeholder:text-muted focus:outline-none sm:w-56"
                                        >
                                        <button type="button" data-tiptap-link-apply title="Apply link" aria-label="Apply link" class="lazy-tiptap-popover-icon">
                                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 10 4 15 9 20" /><path d="M20 4v7a4 4 0 0 1-4 4H4" /></svg>
                                        </button>
                                        <span class="mx-0.5 h-4 w-px bg-subtle" aria-hidden="true"></span>
                                        <a data-tiptap-link-open href="#" target="_blank" rel="noopener noreferrer" title="Open link" aria-label="Open link" class="lazy-tiptap-popover-icon data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-35" data-disabled="true">
                                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6" /><path d="M10 14 21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></svg>
                                        </a>
                                        <button type="button" data-tiptap-link-unset title="Remove link" aria-label="Remove link" class="lazy-tiptap-popover-icon hover:text-danger">
                                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" /></svg>
                                        </button>
                                    </div>
                                </div>
                            @elseif ($tool === 'superscript')
                                <button type="button" data-tiptap-cmd="superscript" title="Superscript" aria-label="Superscript" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 19 8-8" /><path d="m12 19-8-8" /><path d="M20 12h-4c0-1.5.442-2 1.5-2.5S20 8.334 20 7.002c0-.472-.17-.93-.484-1.29a2.105 2.105 0 0 0-2.617-.436c-.42.239-.738.614-.899 1.06" /></svg>
                                </button>
                            @elseif ($tool === 'subscript')
                                <button type="button" data-tiptap-cmd="subscript" title="Subscript" aria-label="Subscript" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 5 8 8" /><path d="m12 5-8 8" /><path d="M20 19h-4c0-1.5.44-2 1.5-2.5S20 15.33 20 14c0-.47-.17-.93-.48-1.29a2.11 2.11 0 0 0-2.62-.44c-.42.24-.74.62-.9 1.07" /></svg>
                                </button>
                            @elseif ($tool === 'align')
                                <button type="button" data-tiptap-cmd="align:left" title="Align Left" aria-label="Align Left" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="21" x2="3" y1="6" y2="6" /><line x1="15" x2="3" y1="12" y2="12" /><line x1="17" x2="3" y1="18" y2="18" /></svg>
                                </button>
                                <button type="button" data-tiptap-cmd="align:center" title="Align Center" aria-label="Align Center" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="21" x2="3" y1="6" y2="6" /><line x1="17" x2="7" y1="12" y2="12" /><line x1="19" x2="5" y1="18" y2="18" /></svg>
                                </button>
                                <button type="button" data-tiptap-cmd="align:right" title="Align Right" aria-label="Align Right" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="21" x2="3" y1="6" y2="6" /><line x1="21" x2="9" y1="12" y2="12" /><line x1="21" x2="7" y1="18" y2="18" /></svg>
                                </button>
                                <button type="button" data-tiptap-cmd="align:justify" title="Justify" aria-label="Justify" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="21" x2="3" y1="6" y2="6" /><line x1="21" x2="3" y1="12" y2="12" /><line x1="21" x2="3" y1="18" y2="18" /></svg>
                                </button>
                            @elseif ($tool === 'image')
                                <button type="button" data-tiptap-cmd="image" title="Add Image" aria-label="Add Image" class="{{ $btnClass }} gap-1 px-1.5 text-xs font-semibold">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 5h6" /><path d="M19 2v6" /><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /><circle cx="9" cy="9" r="2" /></svg>
                                    <span class="hidden sm:inline">Add</span>
                                </button>
                            @elseif ($tool === 'table')
                                <div class="relative" data-tiptap-dropdown="table">
                                    <button type="button" data-tiptap-dropdown-trigger="table" title="Insert Table" aria-label="Insert Table" aria-expanded="false" class="{{ $btnClass }}">
                                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M3 9h18" /><path d="M3 15h18" /><path d="M9 3v18" /><path d="M15 3v18" /></svg>
                                    </button>
                                    <div data-tiptap-dropdown-menu="table" hidden class="lazy-tiptap-table-popover">
                                        <div class="flex items-center justify-between gap-2 pb-2">
                                            <span class="text-xs font-medium text-primary">Insert table</span>
                                            <span data-tiptap-table-label class="font-mono text-[11px] text-muted tabular-nums">3 × 3</span>
                                        </div>
                                        <div class="lazy-tiptap-table-grid" data-tiptap-table-grid>
                                            @for ($r = 1; $r <= 6; $r++)
                                                @for ($c = 1; $c <= 6; $c++)
                                                    <button
                                                        type="button"
                                                        data-tiptap-table-cell
                                                        data-row="{{ $r }}"
                                                        data-col="{{ $c }}"
                                                        data-active="{{ $r <= 3 && $c <= 3 ? 'true' : 'false' }}"
                                                        aria-label="Insert {{ $r }} by {{ $c }} table"
                                                        class="lazy-tiptap-table-cell"
                                                    ></button>
                                                @endfor
                                            @endfor
                                        </div>
                                        <label class="mt-2 flex cursor-pointer items-center justify-between gap-2 border-t border-subtle/80 pt-2 text-xs text-secondary select-none hover:text-primary">
                                            <span>Header row</span>
                                            <input type="checkbox" data-tiptap-table-header checked class="lazy-tiptap-search-checkbox">
                                        </label>
                                    </div>
                                </div>
                            @elseif ($tool === 'horizontalRule')
                                <button type="button" data-tiptap-cmd="horizontalRule" title="Horizontal Rule" aria-label="Horizontal Rule" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" x2="20" y1="12" y2="12" /></svg>
                                </button>
                            @elseif ($tool === 'clearFormat')
                                <button type="button" data-tiptap-cmd="clearFormat" title="Clear Formatting" aria-label="Clear Formatting" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" /><path d="M22 21H7" /><path d="m5 11 9 9" /></svg>
                                </button>
                            @endif
                        @endforeach
                    @endforeach
                    </div>
                </div>

                @if ($hasSearch || $hasFullscreen)
                    <div class="flex shrink-0 items-center gap-0.5 border-l border-subtle/80 pl-1.5">
                        @if ($hasSearch)
                            <div class="relative" data-tiptap-dropdown="search">
                                <button type="button" data-tiptap-dropdown-trigger="search" title="Find & Replace" aria-label="Find & Replace" aria-expanded="false" class="{{ $btnClass }}">
                                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                                </button>
                                <div data-tiptap-dropdown-menu="search" hidden class="lazy-tiptap-search-popover">
                                    {{-- Header: counter + prev/next/close --}}
                                    <div class="flex items-center justify-between gap-2 px-3 pt-2.5 pb-2">
                                        <span data-tiptap-search-count class="font-mono text-xs font-medium text-muted tabular-nums">0 / 0</span>
                                        <div class="flex items-center gap-0.5">
                                            <button type="button" data-tiptap-search-prev title="Previous match (Shift+Enter)" aria-label="Previous match" disabled class="lazy-tiptap-popover-icon disabled:pointer-events-none disabled:opacity-35">
                                                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6" /></svg>
                                            </button>
                                            <button type="button" data-tiptap-search-next title="Next match (Enter)" aria-label="Next match" disabled class="lazy-tiptap-popover-icon disabled:pointer-events-none disabled:opacity-35">
                                                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                                            </button>
                                            <button type="button" data-tiptap-search-close title="Close (Esc)" aria-label="Close search" class="lazy-tiptap-popover-icon">
                                                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                                            </button>
                                        </div>
                                    </div>

                                    {{-- Inputs --}}
                                    <div class="space-y-2 px-3 pb-2.5">
                                        <div data-tiptap-search-field class="lazy-tiptap-search-input-wrap">
                                            <input
                                                type="text"
                                                data-tiptap-search-input
                                                placeholder="Search"
                                                class="h-8 min-w-0 flex-1 bg-transparent px-2.5 text-xs text-primary placeholder:text-muted focus:outline-none"
                                            >
                                            <button type="button" data-tiptap-search-next title="Next match" aria-label="Find next" class="lazy-tiptap-enter-key">
                                                <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 10 4 15 9 20" /><path d="M20 4v7a4 4 0 0 1-4 4H4" /></svg>
                                            </button>
                                        </div>

                                        <div class="lazy-tiptap-search-input-wrap">
                                            <input
                                                type="text"
                                                data-tiptap-replace-input
                                                placeholder="Replace"
                                                class="h-8 min-w-0 flex-1 bg-transparent px-2.5 text-xs text-primary placeholder:text-muted focus:outline-none"
                                            >
                                        </div>

                                        {{-- Match case & Whole words --}}
                                        <div class="space-y-1.5 pt-1">
                                            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs text-secondary select-none hover:text-primary">
                                                <span class="inline-flex items-center gap-2">
                                                    <span class="inline-flex w-5 justify-center font-mono text-[11px] font-semibold text-muted">Aa</span>
                                                    <span>Match case</span>
                                                </span>
                                                <input type="checkbox" data-tiptap-search-case class="lazy-tiptap-search-checkbox">
                                            </label>
                                            <label class="flex cursor-pointer items-center justify-between gap-2 text-xs text-secondary select-none hover:text-primary">
                                                <span class="inline-flex items-center gap-2">
                                                    <span class="inline-flex w-5 justify-center font-mono text-[11px] font-semibold text-muted underline decoration-1 underline-offset-2">ab</span>
                                                    <span>Whole words</span>
                                                </span>
                                                <input type="checkbox" data-tiptap-search-whole class="lazy-tiptap-search-checkbox">
                                            </label>
                                        </div>
                                    </div>

                                    {{-- Regular expression toggle --}}
                                    <div class="border-t border-subtle/80 px-3 py-2.5">
                                        <label class="flex cursor-pointer items-center justify-between gap-2 text-xs text-secondary select-none hover:text-primary">
                                            <span>Use regular expression</span>
                                            <span class="lazy-tiptap-switch">
                                                <input type="checkbox" data-tiptap-search-regex class="sr-only">
                                                <span class="lazy-tiptap-switch-track">
                                                    <span class="lazy-tiptap-switch-thumb"></span>
                                                </span>
                                            </span>
                                        </label>
                                    </div>

                                    {{-- Footer: Replace / Replace all --}}
                                    <div class="flex items-center justify-end gap-1.5 border-t border-subtle/80 px-3 py-2">
                                        <button type="button" data-tiptap-search-replace-one disabled class="lazy-tiptap-search-action">Replace</button>
                                        <button type="button" data-tiptap-search-replace-all disabled class="lazy-tiptap-search-action">Replace all</button>
                                    </div>
                                </div>
                            </div>
                        @endif
                        @if ($hasFullscreen)
                            <button type="button" data-tiptap-cmd="fullscreen" title="Toggle Fullscreen" aria-label="Toggle Fullscreen" class="{{ $btnClass }}">
                                <svg data-tiptap-fs-enter class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" /></svg>
                                <svg data-tiptap-fs-exit class="hidden size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" /><path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" /></svg>
                            </button>
                        @endif
                    </div>
                @endif
            </div>

            @if ($has('table'))
                <div data-tiptap-table-bar hidden class="flex flex-wrap items-center gap-1 border-b border-subtle/80 bg-elevated/50 px-3 py-1 text-[11px]">
                    <span class="mr-1 font-medium text-muted">Table:</span>
                    <button type="button" data-tiptap-table-cmd="addRowBefore" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Row Above</button>
                    <button type="button" data-tiptap-table-cmd="addRowAfter" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Row Below</button>
                    <button type="button" data-tiptap-table-cmd="addColumnBefore" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Col Left</button>
                    <button type="button" data-tiptap-table-cmd="addColumnAfter" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">+ Col Right</button>
                    <span class="mx-0.5 h-3.5 w-px bg-subtle" aria-hidden="true"></span>
                    <button type="button" data-tiptap-table-cmd="toggleHeaderRow" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-primary">Header</button>
                    <button type="button" data-tiptap-table-cmd="deleteRow" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-danger">− Row</button>
                    <button type="button" data-tiptap-table-cmd="deleteColumn" class="h-6 cursor-pointer rounded px-2 text-secondary hover:bg-elevated hover:text-danger">− Col</button>
                    <button type="button" data-tiptap-table-cmd="deleteTable" class="ml-auto h-6 cursor-pointer rounded px-2 font-medium text-danger hover:bg-elevated">Delete Table</button>
                </div>
            @endif
        @endif

        <div
            wire:ignore
            data-lazy-tiptap-content
            @if ($containerMaxWidth !== null) data-has-container="true" @endif
            @class([
                'lazy-tiptap-content w-full flex-1 overflow-y-auto rounded-b-xl px-5 py-4 text-sm text-primary',
                'pb-20' => $hasAi && ! $readonly && ! $disabled,
            ])
            style="min-height: {{ $minHeight }}; @if ($maxHeight) max-height: {{ $maxHeight }}; @endif @if ($containerMaxWidth !== null) --tiptap-content-max: {{ $containerMaxWidth }}; @endif"
        ></div>

        @if ($hasAi && ! $readonly && ! $disabled)
            <div
                data-tiptap-ai-dock
                data-state="idle"
                class="lazy-tiptap-ai-dock"
            >
                {{-- Floating Error Pill --}}
                <div data-tiptap-ai-error hidden class="lazy-tiptap-ai-error">
                    <span data-tiptap-ai-error-text class="min-w-0 truncate"></span>
                    <button type="button" data-tiptap-ai-error-close aria-label="Dismiss error" class="lazy-tiptap-popover-icon size-5!">
                        <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                    </button>
                </div>

                {{-- Upward Quick-Action Menu --}}
                @if ($resolvedAiActions !== [])
                    <div data-tiptap-ai-menu hidden class="lazy-tiptap-ai-menu">
                        <div class="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold text-primary">AI actions</div>
                        @foreach ($resolvedAiActions as $action)
                            @php
                                $actionKey = strtolower($action);
                            @endphp
                            <button type="button" data-tiptap-ai-action="{{ $action }}" class="lazy-tiptap-menu-item">
                                @if (str_contains($actionKey, 'proofread') || str_contains($actionKey, 'grammar'))
                                    <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                                @elseif (str_contains($actionKey, 'improve') || str_contains($actionKey, 'rewrite'))
                                    <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /></svg>
                                @elseif (str_contains($actionKey, 'short'))
                                    <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19-7-7 7-7" /><path d="M19 12H5" /></svg>
                                @elseif (str_contains($actionKey, 'long') || str_contains($actionKey, 'expand') || str_contains($actionKey, 'write'))
                                    <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>
                                @elseif (str_contains($actionKey, 'summar'))
                                    <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="21" x2="3" y1="6" y2="6" /><line x1="15" x2="3" y1="12" y2="12" /><line x1="17" x2="3" y1="18" y2="18" /></svg>
                                @else
                                    <svg class="size-3.5 shrink-0 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /></svg>
                                @endif
                                <span>{{ $action }}</span>
                            </button>
                        @endforeach
                    </div>
                @endif

                {{-- State 1 & 2: Idle Pill / Focused Composer --}}
                <div data-tiptap-ai-composer class="lazy-tiptap-ai-composer">
                    <span data-tiptap-ai-sparkle class="lazy-tiptap-ai-sparkle" aria-hidden="true">
                        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /><path d="M20 3v4" /><path d="M22 5h-4" /><path d="M4 17v2" /><path d="M5 18H3" /></svg>
                    </span>
                    <textarea
                        rows="1"
                        data-tiptap-ai-input
                        placeholder="Ask about this document or request a change..."
                        autocomplete="off"
                        class="lazy-tiptap-ai-textarea"
                    ></textarea>
                    <div class="lazy-tiptap-ai-composer-footer">
                        <span data-tiptap-ai-scope-badge hidden class="lazy-tiptap-ai-scope-badge">Editing selection</span>
                        <button type="button" data-tiptap-ai-send title="Send prompt (Enter)" aria-label="Send prompt" class="lazy-tiptap-ai-send">
                            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 7-7 7 7" /><path d="M12 19V5" /></svg>
                        </button>
                    </div>
                </div>

                {{-- State 3: Loading Pill --}}
                <div data-tiptap-ai-loading hidden class="lazy-tiptap-ai-loading">
                    <span class="inline-flex items-center gap-2.5">
                        <span class="lazy-tiptap-ai-dots" aria-hidden="true">
                            <span></span><span></span><span></span>
                        </span>
                        <span class="text-xs font-medium text-accent">Generating...</span>
                    </span>
                    <button type="button" data-tiptap-ai-cancel title="Stop generating" aria-label="Stop generating" class="lazy-tiptap-ai-stop">
                        <svg class="size-2.5" viewBox="0 0 16 16" fill="currentColor"><rect x="3" y="3" width="10" height="10" rx="2" /></svg>
                    </button>
                </div>

                {{-- State 4: Inline Diff Review Pill --}}
                <div data-tiptap-ai-review hidden class="lazy-tiptap-ai-review">
                    <button type="button" data-tiptap-ai-reject class="lazy-tiptap-ai-reject">
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                        <span>Reject</span>
                    </button>
                    <button type="button" data-tiptap-ai-accept class="lazy-tiptap-ai-accept">
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                        <span>Accept</span>
                    </button>
                    <span class="mx-0.5 h-4 w-px bg-subtle" aria-hidden="true"></span>
                    <button type="button" data-tiptap-ai-dismiss title="Close (Esc)" aria-label="Dismiss review" class="lazy-tiptap-popover-icon">
                        <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                    </button>
                </div>

                {{-- Minimized Restore Trigger --}}
                <button type="button" data-tiptap-ai-restore hidden title="Open AI Assistant" aria-label="Open AI Assistant" class="lazy-tiptap-ai-restore">
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" /></svg>
                    <span>AI</span>
                </button>

                {{-- Subtle Bottom Minimize Handle --}}
                <button type="button" data-tiptap-ai-handle title="Minimize AI bar" aria-label="Minimize AI bar" class="lazy-tiptap-ai-handle">
                    <span></span>
                </button>
            </div>
        @endif

        <textarea
            id="{{ $editorId }}-input"
            data-lazy-tiptap-input
            @if ($name) name="{{ $name }}" @endif
            @disabled($disabled)
            @readonly($readonly)
            @required($required)
            @if ($isInvalid) aria-invalid="true" @endif
            tabindex="-1"
            aria-hidden="true"
            {{ $attributes->except(['class', 'id', 'value'])->class(['sr-only']) }}
        >{{ $initialValue }}</textarea>
    </div>

    @if ($resolvedError || $hint || $showCount)
        <div class="mt-1.5 flex items-start justify-between gap-3">
            <div class="min-w-0">
                @if ($resolvedError)
                    <p class="text-xs text-danger">{{ $resolvedError }}</p>
                @elseif ($hint)
                    <p class="text-xs text-muted">{{ $hint }}</p>
                @endif
            </div>

            @if ($showCount)
                <span data-lazy-tiptap-count class="shrink-0 font-mono text-[11px] text-muted tabular-nums">
                    0 words · 0{{ $maxlength ? ' / ' . $maxlength : '' }} chars
                </span>
            @endif
        </div>
    @endif
</div>
