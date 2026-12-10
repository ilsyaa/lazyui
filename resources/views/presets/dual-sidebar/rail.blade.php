<a
    href="{{ url('/[path]') }}"
    title="{{ ucfirst('[path]') }}"
    class="mb-3 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-foreground transition-opacity hover:opacity-90"
>
    D
</a>

<div data-lazy-nav class="relative flex flex-1 flex-col items-center gap-1.5">
    <button
        type="button"
        data-dual-module="overview"
        title="Overview"
        aria-label="Overview module"
        data-lazy-nav-item
        class="lazy-nav-item relative z-10 flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:text-primary data-active:bg-elevated data-active:text-primary"
    >
        <svg class="size-4 text-chart-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
    </button>

    <button
        type="button"
        data-dual-module="automations"
        title="Automations"
        aria-label="Automations module"
        data-lazy-nav-item
        class="lazy-nav-item relative z-10 flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:text-primary data-active:bg-elevated data-active:text-primary"
    >
        <svg class="size-4 text-chart-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="6" cy="6" r="2.5" />
            <circle cx="18" cy="18" r="2.5" />
            <path d="M8.5 6H14a4 4 0 0 1 4 4v5.5" />
            <path d="M6 8.5V15a3 3 0 0 0 3 3h6.5" />
        </svg>
    </button>

    <div class="my-1 h-px w-6 bg-subtle/60"></div>

    <button
        type="button"
        data-dual-module="analytics"
        title="Analytics"
        aria-label="Analytics module"
        data-lazy-nav-item
        class="lazy-nav-item relative z-10 flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:text-primary data-active:bg-elevated data-active:text-primary"
    >
        <svg class="size-4 text-chart-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19V5" />
            <path d="M9 19v-7" />
            <path d="M14 19v-11" />
            <path d="M19 19v-4" />
        </svg>
    </button>

    <button
        type="button"
        data-dual-module="settings"
        title="Settings"
        aria-label="Settings module"
        data-lazy-nav-item
        class="lazy-nav-item relative z-10 flex size-9 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:text-primary data-active:bg-elevated data-active:text-primary"
    >
        <svg class="size-4 text-chart-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
    </button>
</div>

<button
    type="button"
    data-dual-panel-toggle
    title="Toggle secondary sidebar (Ctrl + B)"
    aria-label="Toggle secondary sidebar"
    class="mt-2 hidden size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated/70 hover:text-primary lg:flex"
>
    <svg data-dual-panel-chevron class="size-4 transition-transform duration-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M9 4v16" />
        <path d="m15 10-2 2 2 2" />
    </svg>
</button>
