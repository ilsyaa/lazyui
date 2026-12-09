<x-lazy::sheet id="lazy-settings-sheet" title="Preferences" description="Customize appearance, surface, and font" side="right" size="md">
    <div id="lazySettings" class="space-y-4">
        {{-- Grouped Card 1: Appearance, Surface & Font --}}
        <div class="lazy-surface divide-y divide-subtle/60 rounded-2xl bg-card dark:bg-elevated/40">
            {{-- Appearance (Theme Mode) --}}
            <div class="p-4">
                <div class="mb-3 flex items-center gap-2">
                    <svg class="size-4 shrink-0 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" aria-hidden="true">
                        <circle cx="12" cy="12" r="5" />
                        <path d="M12 2V4M12 20V22M4 12L2 12M22 12L20 12M19.7773 4.22217L17.5553 6.25375M4.22266 4.22217L6.44467 6.25375M6.44531 17.5557L4.22309 19.7779M19.7773 19.7778L17.5553 17.5555" />
                    </svg>
                    <span class="text-sm font-medium text-primary">Appearance</span>
                </div>

                <div class="grid grid-cols-3 gap-2">
                    {{-- Light --}}
                    <button
                        type="button"
                        data-theme-mode="light"
                        onclick="window.LazySettings?.setTheme('light')"
                        class="group flex flex-col items-center gap-1.5 focus:outline-hidden"
                    >
                        <div class="w-full rounded-xl p-1 ring-1 ring-transparent transition-[box-shadow,transform] duration-150 group-hover:ring-strong/50 group-active:scale-[0.97] group-data-active:ring-primary/55">
                            <div class="relative flex aspect-16/11 w-full flex-col justify-between overflow-hidden rounded-lg bg-zinc-200 p-2 inset-ring inset-ring-black/10 dark:bg-zinc-600/55 dark:inset-ring-white/10">
                                <div class="flex items-center gap-1">
                                    <span class="size-1 rounded-full bg-zinc-400 dark:bg-zinc-400/70"></span>
                                    <span class="size-1 rounded-full bg-zinc-400 dark:bg-zinc-400/70"></span>
                                    <span class="size-1 rounded-full bg-zinc-400 dark:bg-zinc-400/70"></span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <span class="size-5 shrink-0 rounded-full bg-linear-to-br from-white to-zinc-300 shadow-xs ring-1 ring-black/10 dark:from-zinc-300 dark:to-zinc-500 dark:ring-white/15"></span>
                                    <div class="flex-1 space-y-1.5">
                                        <span class="block h-1.5 w-3/4 rounded-full bg-zinc-400/90 dark:bg-zinc-300/60"></span>
                                        <span class="block h-1 w-full rounded-full bg-zinc-400/50 dark:bg-zinc-300/35"></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <span class="text-xs font-medium text-muted transition-colors group-hover:text-secondary group-data-active:text-primary">Light</span>
                    </button>

                    {{-- Dark --}}
                    <button
                        type="button"
                        data-theme-mode="dark"
                        onclick="window.LazySettings?.setTheme('dark')"
                        class="group flex flex-col items-center gap-1.5 focus:outline-hidden"
                    >
                        <div class="w-full rounded-xl p-1 ring-1 ring-transparent transition-[box-shadow,transform] duration-150 group-hover:ring-strong/50 group-active:scale-[0.97] group-data-active:ring-primary/55">
                            <div class="relative flex aspect-16/11 w-full flex-col justify-between overflow-hidden rounded-lg bg-zinc-800 p-2 inset-ring inset-ring-white/10 dark:bg-zinc-900">
                                <div class="flex items-center gap-1">
                                    <span class="size-1 rounded-full bg-zinc-600"></span>
                                    <span class="size-1 rounded-full bg-zinc-600"></span>
                                    <span class="size-1 rounded-full bg-zinc-600"></span>
                                </div>
                                <div class="flex items-center gap-2">
                                    <span class="size-5 shrink-0 rounded-full bg-linear-to-br from-zinc-600 to-zinc-950 shadow-xs ring-1 ring-white/10"></span>
                                    <div class="flex-1 space-y-1.5">
                                        <span class="block h-1.5 w-3/4 rounded-full bg-zinc-500/80"></span>
                                        <span class="block h-1 w-full rounded-full bg-zinc-700/80"></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <span class="text-xs font-medium text-muted transition-colors group-hover:text-secondary group-data-active:text-primary">Dark</span>
                    </button>

                    {{-- Auto --}}
                    <button
                        type="button"
                        data-theme-mode="auto"
                        onclick="window.LazySettings?.setTheme('auto')"
                        class="group flex flex-col items-center gap-1.5 focus:outline-hidden"
                    >
                        <div class="w-full rounded-xl p-1 ring-1 ring-transparent transition-[box-shadow,transform] duration-150 group-hover:ring-strong/50 group-active:scale-[0.97] group-data-active:ring-primary/55">
                            <div class="relative flex aspect-16/11 w-full flex-col justify-between overflow-hidden rounded-lg bg-zinc-800 p-2 inset-ring inset-ring-white/10 dark:bg-zinc-900">
                                <div class="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-zinc-200 dark:bg-zinc-600/55"></div>
                                <div class="relative flex items-center gap-1">
                                    <span class="size-1 rounded-full bg-zinc-400 dark:bg-zinc-400/70"></span>
                                    <span class="size-1 rounded-full bg-zinc-400 dark:bg-zinc-400/70"></span>
                                    <span class="size-1 rounded-full bg-zinc-400 dark:bg-zinc-400/70"></span>
                                </div>
                                <div class="relative flex items-center gap-2">
                                    <span class="size-5 shrink-0 rounded-full bg-linear-to-br from-zinc-200 to-zinc-500 shadow-xs ring-1 ring-black/15 dark:from-zinc-300 dark:to-zinc-600 dark:ring-white/15"></span>
                                    <div class="flex-1 space-y-1.5">
                                        <span class="block h-1.5 w-3/4 rounded-full bg-zinc-500/80"></span>
                                        <span class="block h-1 w-full rounded-full bg-zinc-700/80"></span>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <span class="text-xs font-medium text-muted transition-colors group-hover:text-secondary group-data-active:text-primary">Auto</span>
                    </button>
                </div>
            </div>

            {{-- Surface Style Row --}}
            <div class="flex items-center justify-between gap-3 px-4 py-3">
                <div class="flex items-center gap-2">
                    <svg class="size-4 shrink-0 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" aria-hidden="true">
                        <rect x="3" y="3" width="18" height="18" rx="4" />
                        <path d="M3 9h18" />
                    </svg>
                    <span class="text-sm font-medium text-primary">Surface</span>
                </div>

                <div class="inline-flex items-center gap-1 rounded-xl bg-elevated/65 p-1 inset-ring inset-ring-subtle/60 dark:bg-canvas/70">
                    <button
                        type="button"
                        data-theme-style="shadow"
                        onclick="window.LazySettings?.setStyle('shadow')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Shadow
                    </button>
                    <button
                        type="button"
                        data-theme-style="border"
                        onclick="window.LazySettings?.setStyle('border')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Border
                    </button>
                    <button
                        type="button"
                        data-theme-style="flat"
                        onclick="window.LazySettings?.setStyle('flat')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Flat
                    </button>
                </div>
            </div>

            {{-- Palette Row --}}
            <div class="flex items-center justify-between gap-3 px-4 py-3">
                <div class="flex items-center gap-2">
                    <svg class="size-4 shrink-0 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" aria-hidden="true">
                        <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                        <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                        <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                        <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2Z" />
                    </svg>
                    <span class="text-sm font-medium text-primary">Palette</span>
                </div>

                <div class="inline-flex items-center gap-1 rounded-xl bg-elevated/65 p-1 inset-ring inset-ring-subtle/60 dark:bg-canvas/70">
                    <button
                        type="button"
                        data-theme-palette="default"
                        onclick="window.LazySettings?.setPalette('default')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Default
                    </button>
                    <button
                        type="button"
                        data-theme-palette="soft"
                        onclick="window.LazySettings?.setPalette('soft')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Soft
                    </button>
                </div>
            </div>

            {{-- Font Row --}}
            <div class="flex items-center justify-between gap-3 px-4 py-3">
                <div class="flex items-center gap-2">
                    <svg class="size-4 shrink-0 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" aria-hidden="true">
                        <path d="M4 7V4h16v3" />
                        <path d="M9 20h6" />
                        <path d="M12 4v16" />
                    </svg>
                    <span class="text-sm font-medium text-primary">Font</span>
                </div>

                <div class="inline-flex items-center gap-1 rounded-xl bg-elevated/65 p-1 inset-ring inset-ring-subtle/60 dark:bg-canvas/70">
                    <button
                        type="button"
                        data-theme-font="inter"
                        onclick="window.LazySettings?.setFont('inter')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                        style="font-family: 'Inter', ui-sans-serif, system-ui, sans-serif;"
                    >
                        Inter
                    </button>
                    <button
                        type="button"
                        data-theme-font="sans"
                        onclick="window.LazySettings?.setFont('sans')"
                        class="h-7 rounded-lg px-2.5 text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                        style="font-family: ui-sans-serif, system-ui, sans-serif;"
                    >
                        Sans
                    </button>
                    <button
                        type="button"
                        data-theme-font="mono"
                        onclick="window.LazySettings?.setFont('mono')"
                        class="h-7 rounded-lg px-2.5 font-mono text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Mono
                    </button>
                    <button
                        type="button"
                        data-theme-font="serif"
                        onclick="window.LazySettings?.setFont('serif')"
                        class="h-7 rounded-lg px-2.5 font-serif text-xs font-medium text-muted transition-[color,background-color,box-shadow] duration-150 hover:text-secondary data-active:bg-card data-active:text-primary data-active:shadow-xs dark:data-active:bg-elevated"
                    >
                        Serif
                    </button>
                </div>
            </div>
        </div>

        {{-- Grouped Card 2: Utilities --}}
        <div class="lazy-surface divide-y divide-subtle/60 rounded-2xl bg-card dark:bg-elevated/40">
            <div class="flex items-center justify-between gap-3 px-4 py-3">
                <div class="flex items-center gap-2">
                    <svg class="size-4 shrink-0 text-secondary" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" aria-hidden="true">
                        <rect x="2" y="5" width="20" height="14" rx="3" />
                        <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
                    </svg>
                    <span class="text-sm font-medium text-primary">Quick toggle</span>
                </div>
                <div class="flex shrink-0 items-center gap-1">
                    <kbd class="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-subtle bg-elevated/60 px-1.5 font-mono text-xs text-secondary">Ctrl</kbd>
                    <span class="text-xs text-muted">+</span>
                    <kbd class="inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-subtle bg-elevated/60 px-1.5 font-mono text-xs text-secondary">D</kbd>
                </div>
            </div>
        </div>
    </div>

    <x-slot:footer>
        <div class="flex items-center justify-between gap-3">
            <button
                type="button"
                onclick="window.LazySettings?.resetAppearance()"
                class="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
            >
                <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                </svg>
                <span>Reset default</span>
            </button>
            <button
                type="button"
                data-lazy-sheet-close
                class="inline-flex h-9 items-center justify-center rounded-full bg-accent px-5 text-xs font-medium text-accent-foreground transition-opacity hover:opacity-90 active:scale-[0.98]"
            >
                Done
            </button>
        </div>
    </x-slot:footer>
</x-lazy::sheet>
