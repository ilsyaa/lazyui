@extends('[path].layouts.app')

@section('title', 'Dashboard — ' . ucfirst('[path]'))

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
