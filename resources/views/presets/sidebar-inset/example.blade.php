@extends('[path].layouts.app')

@section('title', 'Dashboard — ' . ucfirst('[path]'))

@section('header')
    <x-lazy::layout.header>
        <x-lazy::breadcrumb>
            <x-lazy::breadcrumb.item>{{ ucfirst('[path]') }}</x-lazy::breadcrumb.item>
            <x-lazy::breadcrumb.item active>Dashboard</x-lazy::breadcrumb.item>
        </x-lazy::breadcrumb>

        <x-slot:actions>
            <div class="flex items-center gap-1.5">
                <button
                    type="button"
                    onclick="window.LazySettings?.setTheme('toggle')"
                    aria-label="Toggle theme"
                    title="Toggle light / dark theme"
                    class="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-secondary transition-colors hover:bg-elevated hover:text-primary"
                >
                    <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 3v18" />
                        <path d="M12 8l5.5-3.2M12 12l7.5-4.3M12 16l6.5-3.8" />
                    </svg>
                </button>

                <button
                    type="button"
                    data-lazy-sheet-open="lazy-settings-sheet"
                    aria-label="Preferences"
                    title="Preferences (Ctrl + D)"
                    class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-secondary transition-colors hover:bg-elevated hover:text-primary"
                >
                    <svg class="size-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <line x1="4" x2="20" y1="6" y2="6" />
                        <circle cx="9" cy="6" r="2" fill="currentColor" />
                        <line x1="4" x2="20" y1="12" y2="12" />
                        <circle cx="15" cy="12" r="2" fill="currentColor" />
                        <line x1="4" x2="20" y1="18" y2="18" />
                        <circle cx="10" cy="18" r="2" fill="currentColor" />
                    </svg>
                    <span class="hidden sm:inline">Preferences</span>
                </button>
            </div>
        </x-slot:actions>
    </x-lazy::layout.header>
@endsection

@section('content')
    <x-lazy::layout.container size="wide">
    <div class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <h1 class="text-2xl font-medium tracking-tight text-primary">Dashboard</h1>
            <p class="mt-1 text-sm text-secondary">Starter layout ready for your application.</p>
        </div>

        <x-lazy::button variant="secondary" data-lazy-sheet-open="lazy-settings-sheet">
            Customize Theme
        </x-lazy::button>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
        <div class="lazy-surface rounded-2xl bg-card p-5">
            <p class="text-xs font-medium text-muted">Total Users</p>
            <p class="mt-2 text-2xl font-semibold tabular-nums text-primary">1,284</p>
        </div>
        <div class="lazy-surface rounded-2xl bg-card p-5">
            <p class="text-xs font-medium text-muted">Active Sessions</p>
            <p class="mt-2 text-2xl font-semibold tabular-nums text-primary">342</p>
        </div>
        <div class="lazy-surface rounded-2xl bg-card p-5">
            <p class="text-xs font-medium text-muted">Monthly Revenue</p>
            <p class="mt-2 text-2xl font-semibold tabular-nums text-primary">$24,500</p>
        </div>
    </div>

    <section class="lazy-surface mt-6 rounded-2xl bg-card p-6">
        <h2 class="text-base font-semibold text-primary">Getting Started</h2>
        <p class="mt-1.5 text-sm leading-relaxed text-secondary">
            Edit this page at <code class="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-primary">resources/views/[path]/index.blade.php</code> and customize your navigation in <code class="rounded bg-elevated px-1.5 py-0.5 font-mono text-xs text-primary">resources/views/[path]/layouts/sidebar.blade.php</code>.
        </p>
    </section>
    </x-lazy::layout.container>
@endsection
